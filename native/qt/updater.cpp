#include "updater.h"
#include "version.h"
#include <QJsonDocument>
#include <QJsonObject>
#include <QJsonArray>
#include <QDir>
#include <QFileInfo>
#include <QSaveFile>
#include <QDateTime>
#include <QTimer>
#include <QDesktopServices>
#include <QProcess>
#include <QCoreApplication>
#ifndef Q_OS_WIN
#include <sys/stat.h>
#include <fcntl.h>
#include <unistd.h>
#endif
static const QString origin="https://github.com/romantrnt/wwatcher/releases";
static const QString platform=
#ifdef Q_OS_WIN
 "windows";
#else
 "linux";
#endif
static bool allowed(const QUrl&u){return u.scheme()=="https"&&u.port()==-1&&u.userInfo().isEmpty()&&QStringList{"github.com","objects.githubusercontent.com","release-assets.githubusercontent.com","api.github.com"}.contains(u.host());}
NativeUpdater::NativeUpdater(const QString&profile,QObject*parent):QObject(parent),m_profile(profile){
 QDir().mkpath(profile+"/updates");QFile::setPermissions(profile+"/updates",QFileDevice::ReadOwner|QFileDevice::WriteOwner|QFileDevice::ExeOwner);
 QFile file(profile+"/updates/state.json");QJsonObject saved;if(file.open(QIODevice::ReadOnly))saved=QJsonDocument::fromJson(file.read(16384)).object();m_floor=quint32(saved["floor"].toDouble());
 const auto elapsed=QDateTime::currentSecsSinceEpoch()-qint64(saved["checkedAt"].toDouble());
 if(saved["build"].toString()!=WWATCHER_TAG||elapsed<0||elapsed>=12*3600)QTimer::singleShot(15000,this,&NativeUpdater::check);
}
NativeUpdater::~NativeUpdater(){if(m_reply){m_reply->disconnect(this);m_reply->abort();}if(m_output)m_output->close();}
void NativeUpdater::setState(const QString&s){m_state=s;emit changed();}
void NativeUpdater::fail(){if(m_output){m_output->close();m_output.reset();}m_stage.reset();m_file.clear();setState("error");}
void NativeUpdater::saveMetadata(){QSaveFile f(m_profile+"/updates/state.json");if(f.open(QIODevice::WriteOnly)){f.setPermissions(QFileDevice::ReadOwner|QFileDevice::WriteOwner);f.write(QJsonDocument(QJsonObject{{"floor",double(m_floor)},{"checkedAt",double(QDateTime::currentSecsSinceEpoch())},{"build",WWATCHER_TAG}}).toJson(QJsonDocument::Compact));f.commit();}}
void NativeUpdater::fetch(const QUrl&url,qint64 limit,std::function<void(QByteArray)>done,bool binary,int redirects){
 if(!allowed(url)||redirects>5){fail();return;}QNetworkRequest request(url);request.setHeader(QNetworkRequest::UserAgentHeader,"wwatcher/"+QByteArray(WWATCHER_VERSION));request.setRawHeader("Accept","application/vnd.github+json");request.setAttribute(QNetworkRequest::RedirectPolicyAttribute,QNetworkRequest::ManualRedirectPolicy);request.setTransferTimeout(30000);
 auto reply=m_network.get(request);m_reply=reply;auto bytes=std::make_shared<QByteArray>();auto over=std::make_shared<bool>(false);
 auto timeout=new QTimer(reply);timeout->setSingleShot(true);connect(timeout,&QTimer::timeout,reply,&QNetworkReply::abort);timeout->start(binary?180000:12000);
 connect(reply,&QNetworkReply::readyRead,this,[this,reply,bytes,over,limit,binary]{
  const auto chunk=reply->readAll();const auto status=reply->attribute(QNetworkRequest::HttpStatusCodeAttribute).toInt();if(status>=300&&status<400)return;
  if(binary){m_received+=quint64(chunk.size());if(m_received>quint64(limit)||!m_output||m_output->write(chunk)!=chunk.size()){*over=true;reply->abort();return;}m_hash.addData(chunk);emit changed();}
  else{bytes->append(chunk);if(bytes->size()>limit){*over=true;reply->abort();}}
 });
 connect(reply,&QNetworkReply::finished,this,[this,reply,bytes,over,done,binary,redirects,limit]{
  m_reply=nullptr;const auto status=reply->attribute(QNetworkRequest::HttpStatusCodeAttribute).toInt();const auto redirect=reply->attribute(QNetworkRequest::RedirectionTargetAttribute).toUrl();const auto next=reply->url().resolved(redirect);const bool ok=reply->error()==QNetworkReply::NoError&&!(*over);reply->deleteLater();
  if(ok&&status>=300&&status<400&&!redirect.isEmpty()){fetch(next,limit,done,binary,redirects+1);return;}
  if(!ok||status!=200){fail();return;}done(*bytes);
 });
}
void NativeUpdater::check(){
 if(m_reply||m_state=="installed")return;m_stage.reset();m_file.clear();m_plan={};m_received=0;setState("checking");
 fetch(QUrl("https://api.github.com/repos/romantrnt/wwatcher/releases?per_page=30"),1000000,[this](QByteArray bytes){
  const auto releases=QJsonDocument::fromJson(bytes);if(!releases.isArray()){fail();return;}QString selected;
  for(const auto&item:releases.array()){const auto r=item.toObject();const auto tag=r["tag_name"].toString();if(r["draft"].toBool(true)||!newerRelease(tag,WWATCHER_TAG)||(!selected.isEmpty()&&!newerRelease(tag,selected)))continue;
   const auto v=releaseVersion(tag);const auto name=QString("wwatcher-%1.%2.%3-%4").arg(v[0]).arg(v[1]).arg(v[2]).arg(platform=="linux"?"linux-x86_64.AppImage":"win-x64.exe");bool asset=false,manifest=false;
   for(const auto&a:r["assets"].toArray()){const auto o=a.toObject();const auto n=o["name"].toString();const bool exact=o["state"]=="uploaded"&&o["browser_download_url"].toString()==origin+"/download/"+tag+"/"+n;asset|=exact&&n==name;manifest|=exact&&n=="update-manifest.txt";}
   if(asset&&manifest)selected=tag;
  }
  if(selected.isEmpty()){saveMetadata();setState("current");return;}
  fetch(QUrl(origin+"/download/"+selected+"/update-manifest.txt"),16384,[this,selected](QByteArray manifest){
   QFile key(":/wwatcher/update-public.pem");if(!key.open(QIODevice::ReadOnly)){fail();return;}
   try{auto plan=verifyUpdateManifest(manifest,key.readAll(),platform);if(plan.tag!=selected||plan.code<=WWATCHER_BUILD_CODE||plan.code<m_floor||!newerRelease(plan.tag,WWATCHER_TAG)){fail();return;}m_floor=plan.code;m_plan=plan;saveMetadata();setState("available");}catch(const std::exception&){fail();}
  });
 });
}
void NativeUpdater::download(){
 if(m_reply||m_state!="available")return;m_stage=std::make_unique<QTemporaryDir>(m_profile+"/updates/stage-XXXXXX");if(!m_stage->isValid()){fail();return;}m_file=m_stage->filePath(m_plan.name);m_output=std::make_unique<QFile>(m_file);if(!m_output->open(QIODevice::WriteOnly|QIODevice::NewOnly)){fail();return;}m_output->setPermissions(QFileDevice::ReadOwner|QFileDevice::WriteOwner);m_received=0;m_hash.reset();setState("downloading");
 fetch(QUrl(origin+"/download/"+m_plan.tag+"/"+m_plan.name),qint64(m_plan.size),[this](QByteArray){const bool ok=m_output&&m_output->flush()&&m_received==m_plan.size&&m_hash.result().toHex()==m_plan.sha256;if(m_output){m_output->close();m_output.reset();}if(!ok){fail();return;}setState("ready");},true);
}
bool NativeUpdater::verifyFile(const QString&path)const{QFile f(path);if(!f.open(QIODevice::ReadOnly)||quint64(f.size())!=m_plan.size)return false;QCryptographicHash hash(QCryptographicHash::Sha256);while(!f.atEnd()){auto chunk=f.read(1024*1024);if(chunk.isEmpty()&&f.error()!=QFileDevice::NoError)return false;hash.addData(chunk);}return hash.result().toHex()==m_plan.sha256;}
void NativeUpdater::install(){
 if(m_state!="ready"||!m_stage||!verifyFile(m_file)){fail();return;}
#ifdef Q_OS_WIN
 // The signed hash authenticates this installer; Authenticode is a separate publisher feature.
 if(!QProcess::startDetached(m_file,{})){fail();return;}m_stage->setAutoRemove(false);setState("installer");
#else
 const auto target=qEnvironmentVariable("APPIMAGE");const auto parent=QFileInfo(target).absolutePath();struct stat old{},dir{};
 if(!QFileInfo(target).isAbsolute()||!target.endsWith(".AppImage")||::lstat(QFile::encodeName(target).constData(),&old)!=0||::lstat(QFile::encodeName(parent).constData(),&dir)!=0||!S_ISREG(old.st_mode)||old.st_nlink!=1||old.st_uid!=::getuid()||(old.st_mode&0022)||!S_ISDIR(dir.st_mode)||dir.st_uid!=::getuid()||(dir.st_mode&0022)||QFileInfo(target).canonicalFilePath()!=QDir::cleanPath(target)){fail();return;}
 QTemporaryDir swap(parent+"/.wwatcher-update-XXXXXX");if(!swap.isValid()){fail();return;}const auto next=swap.filePath("new"),backup=swap.filePath("previous.AppImage");
 if(!QFile::copy(m_file,next)||!verifyFile(next)||!QFile::copy(target,backup)){fail();return;}::chmod(QFile::encodeName(next).constData(),old.st_mode&0755);::chmod(QFile::encodeName(backup).constData(),0700);
 for(const auto&file:{next,backup}){int fd=::open(QFile::encodeName(file).constData(),O_RDONLY|O_NOFOLLOW);if(fd<0){fail();return;}const int ok=::fsync(fd);::close(fd);if(ok!=0){fail();return;}}
 int stageFd=::open(QFile::encodeName(swap.path()).constData(),O_RDONLY|O_DIRECTORY);if(stageFd<0){fail();return;}const int stageSync=::fsync(stageFd);::close(stageFd);if(stageSync!=0){fail();return;}
 struct stat current{};if(::lstat(QFile::encodeName(target).constData(),&current)!=0||current.st_ino!=old.st_ino||current.st_dev!=old.st_dev||current.st_nlink!=1||current.st_size!=old.st_size||current.st_mtim.tv_sec!=old.st_mtim.tv_sec||current.st_mtim.tv_nsec!=old.st_mtim.tv_nsec||::rename(QFile::encodeName(next).constData(),QFile::encodeName(target).constData())!=0){fail();return;}
 swap.setAutoRemove(false);int fd=::open(QFile::encodeName(parent).constData(),O_RDONLY|O_DIRECTORY);if(fd>=0){::fsync(fd);::close(fd);}setState("installed");
#endif
}
void NativeUpdater::restart(){if(m_state!="installed")return;
#ifndef Q_OS_WIN
 const auto image=qEnvironmentVariable("APPIMAGE");if(!image.isEmpty()&&QProcess::startDetached(image,{"--profile",m_profile}))QCoreApplication::quit();
#endif
}
void NativeUpdater::openReleases(){QDesktopServices::openUrl(QUrl(origin));}
