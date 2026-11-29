// This acceptance harness is not packaged and exposes no runtime test hooks.
#include "updater.h"
#include <QCoreApplication>
#include <QDirIterator>
#include <QFileInfo>
#include <QTextStream>
#include <stdexcept>
#include <source_location>
class NativeUpdateAcceptance {
 static void require(bool b,const std::source_location&where=std::source_location::current()){if(!b)throw std::runtime_error("Native AppImage update acceptance failed at line "+std::to_string(where.line()));}
 static QByteArray read(const QString&p){QFile f(p);require(f.open(QIODevice::ReadOnly));return f.readAll();}
 static void write(const QString&p,const QByteArray&b){QFile f(p);require(f.open(QIODevice::WriteOnly|QIODevice::NewOnly));require(f.write(b)==b.size());f.close();require(f.setPermissions(QFileDevice::ReadOwner|QFileDevice::WriteOwner|QFileDevice::ExeOwner));}
public:
 static void run(){
  QTemporaryDir temp;require(temp.isValid());const auto target=temp.filePath("wwatcher.AppImage");write(target,"previous-version");qputenv("APPIMAGE",target.toUtf8());
  NativeUpdater updater(temp.filePath("profile"));const QByteArray next="verified-new-version";
  auto stage=[&](QByteArray data){updater.m_stage=std::make_unique<QTemporaryDir>(temp.filePath("stage-XXXXXX"));require(updater.m_stage->isValid());updater.m_file=updater.m_stage->filePath("new.AppImage");write(updater.m_file,data);updater.m_plan.size=quint64(next.size());updater.m_plan.sha256=QCryptographicHash::hash(next,QCryptographicHash::Sha256).toHex();updater.m_state="ready";};
  stage("tampered-new-version");updater.install();require(updater.state()=="error"&&read(target)=="previous-version");
  const auto link=temp.filePath("link.AppImage");require(QFile::link(target,link));qputenv("APPIMAGE",link.toUtf8());stage(next);updater.install();require(updater.state()=="error"&&read(target)=="previous-version");
  qputenv("APPIMAGE",target.toUtf8());stage(next);updater.install();require(updater.state()=="installed"&&read(target)==next);bool backup=false;
  QDirIterator files(temp.path(),{"previous.AppImage"},QDir::Files|QDir::Hidden,QDirIterator::Subdirectories);while(files.hasNext())backup|=read(files.next())=="previous-version";require(backup);
  QTextStream(stdout)<<"PASS: tampered update and symlink refused; verified AppImage replaced atomically with previous version preserved.\n";
 }
};
int main(int argc,char**argv){QCoreApplication app(argc,argv);try{NativeUpdateAcceptance::run();return 0;}catch(const std::exception&e){QTextStream(stderr)<<e.what()<<"\n";return 1;}}
