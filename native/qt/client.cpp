#include "client.h"
#include <QFile>
#include <QDir>
#include <QSaveFile>
#include <QGuiApplication>
#include <QClipboard>
#include <QDesktopServices>
#include <QJsonArray>
#include <QStyleHints>
#include <QPalette>
static QByteArray schema(){QFile f(":/wwatcher/room-client-v1.schema.json");if(!f.open(QIODevice::ReadOnly))qFatal("Room contract unavailable");return f.readAll();}
static bool validServer(const QUrl&u){return u.isValid()&&!u.host().isEmpty()&&u.userInfo().isEmpty()&&u.toString().size()<=4096&&(u.scheme()=="https"||(u.scheme()=="http"&&(u.host()=="localhost"||u.host()=="127.0.0.1"||u.host()=="::1")));}
ClientController::ClientController(const QString&p,QObject*parent):QObject(parent),m_profile(p),m_contract(schema()){
 QDir().mkpath(p);QFile::setPermissions(p,QFileDevice::ReadOwner|QFileDevice::WriteOwner|QFileDevice::ExeOwner);m_poll.setInterval(500);connect(&m_poll,&QTimer::timeout,this,&ClientController::poll);
 QFile f(p+"/server.json");if(f.open(QIODevice::ReadOnly))m_config=QJsonDocument::fromJson(f.read(16384)).object();
 m_server=QUrl(m_config["server"].toString());if(!validServer(m_server))m_server=QUrl("https://170.168.16.240/");
 m_uiMotion=m_config.value("uiMotion").toBool(true);
 const auto language=m_config["uiLanguage"].toString();if(QStringList{"ru","en","zh"}.contains(language)){m_uiLanguage=language;m_haveLanguage=true;}
 const auto theme=m_config["uiThemeMode"].toString();if(QStringList{"system","light","dark"}.contains(theme)){m_themeMode=theme;m_haveTheme=true;}
 connect(QGuiApplication::styleHints(),&QStyleHints::colorSchemeChanged,this,[this]{if(m_themeMode=="system"){m_uiSyncPending=false;emit uiPreferencesChanged();syncUiPreferences();}});
}
QString ClientController::uiTheme()const{
 if(m_themeMode!="system")return m_themeMode;
 auto scheme=QGuiApplication::styleHints()->colorScheme();
 if(scheme==Qt::ColorScheme::Dark)return "dark";if(scheme==Qt::ColorScheme::Light)return "light";
 return QGuiApplication::palette().color(QPalette::Window).lightness()<128?"dark":"light";
}
void ClientController::saveConfig(){
 m_config["uiMotion"]=m_uiMotion;m_config["server"]=m_server.toString();if(m_haveLanguage)m_config["uiLanguage"]=m_uiLanguage;if(m_haveTheme)m_config["uiThemeMode"]=m_themeMode;
 QSaveFile f(m_profile+"/server.json");if(!f.open(QIODevice::WriteOnly)){error("Cannot save application settings.");return;}
 f.setPermissions(QFileDevice::ReadOwner|QFileDevice::WriteOwner);f.write(QJsonDocument(m_config).toJson(QJsonDocument::Compact));if(!f.commit())error("Cannot save application settings.");
}
void ClientController::setUiMotion(bool enabled){if(m_uiMotion==enabled)return;m_uiMotion=enabled;saveConfig();emit uiPreferencesChanged();}
bool ClientController::setUiLanguage(const QString&language){
 if(!QStringList{"ru","en","zh"}.contains(language))return false;
 if(m_haveLanguage&&m_uiLanguage==language)return true;m_uiLanguage=language;m_haveLanguage=true;m_uiSyncPending=false;saveConfig();emit uiPreferencesChanged();syncUiPreferences();return true;
}
bool ClientController::setUiThemeMode(const QString&mode){
 if(!QStringList{"system","light","dark"}.contains(mode))return false;
 if(m_haveTheme&&m_themeMode==mode)return true;m_themeMode=mode;m_haveTheme=true;m_uiSyncPending=false;saveConfig();emit uiPreferencesChanged();syncUiPreferences();return true;
}
void ClientController::adoptUiPreferences(const QJsonObject&p){
 bool changed=false;const auto language=p["language"].toString(),theme=p["theme"].toString();
 if(!m_haveLanguage&&QStringList{"ru","en","zh"}.contains(language)){m_uiLanguage=language;m_haveLanguage=true;changed=true;}
 if(!m_haveTheme&&QStringList{"light","dark"}.contains(theme)){m_themeMode=theme;m_haveTheme=true;changed=true;}
 if(changed){saveConfig();emit uiPreferencesChanged();}
}
void ClientController::syncUiPreferences(){
 if(!m_ready||!m_snapshot["attached"].toBool())return;
 const auto p=m_snapshot["preferences"].toObject();
 if(p["language"].toString()==m_uiLanguage&&p["theme"].toString()==uiTheme()){m_uiSyncPending=false;return;}
 if(m_uiSyncPending)return;m_uiSyncPending=true;
 m_silentRequests.insert(command("preferences",{{"values",QVariantMap{{"language",m_uiLanguage},{"theme",uiTheme()}}}}));
}
bool ClientController::ownOrigin(const QUrl&u)const{return validServer(u)&&u.scheme()==m_server.scheme()&&u.host().compare(m_server.host(),Qt::CaseInsensitive)==0&&u.port(u.scheme()=="https"?443:80)==m_server.port(m_server.scheme()=="https"?443:80);}
void ClientController::error(const QString&s){if(m_error==s)return;m_error=s;emit connectionErrorChanged();}
void ClientController::queuedReply(const QJsonObject&o){auto map=o.toVariantMap();QTimer::singleShot(0,this,[this,map]{if(!m_silentRequests.remove(map.value("requestId").toString()))emit actionFinished(map);});}
void ClientController::reply(const QJsonObject&r,const QString&code){queuedReply({{"version",1},{"requestId",r["requestId"]},{"ok",false},{"code",code},{"message",""},{"pending",false}});}
void ClientController::reset(){++m_generation;m_ready=false;m_poll.stop();for(const auto&t:m_tasks)if(t.kind=="command")reply(t.request,"OFFLINE");while(!m_queue.isEmpty())reply(m_queue.dequeue(),"OFFLINE");m_tasks.clear();m_polling=m_commanding=false;m_snapshot={};m_uiSyncPending=false;emit snapshotChanged();if(m_micPending){m_micPending=false;emit microphoneDecision(false);}}
bool ClientController::connectServer(const QUrl&url){if(!validServer(url)){error("Use an HTTPS server address, or local loopback HTTP.");return false;}const QUrl previousPage=m_page;QUrl target=url;if(url==m_server&&ownOrigin(m_page)&&m_snapshot["route"]=="room")target=m_page;reset();m_server=target;m_page=QUrl();error("");saveConfig();emit serverUrlChanged();if(target==previousPage)emit reloadRequested();return true;}
void ClientController::acknowledgeNavigation(const QUrl&url){
 if(!ownOrigin(url))return;
 for(const auto&token:m_tasks.keys()){
  const auto task=m_tasks.value(token);if(task.kind!="command")continue;const auto type=task.request["type"].toString();bool accepted=false;
  if(type=="join"){const auto target=m_server.resolved(QUrl(task.request["invitation"].toString()));accepted=ownOrigin(target)&&QRegularExpression("^/r/[A-Za-z0-9_-]{24}$").match(target.path()).hasMatch()&&target.path()==url.path();}
  else if(type=="leave")accepted=url.path()=="/";
  if(accepted){m_tasks.remove(token);queuedReply({{"version",1},{"requestId",task.request["requestId"]},{"ok",true},{"code","OK"},{"message",""},{"pending",true}});}
 }
}
void ClientController::pageStarted(const QUrl&url){acknowledgeNavigation(url);reset();m_page=url;error("");}
void ClientController::pageReady(const QUrl&url){if(!ownOrigin(url)){pageFailed();return;}m_page=url;m_ready=true;m_misses=0;error("");m_poll.start();poll();}
void ClientController::pageLocationChanged(const QUrl&url){if(ownOrigin(url))m_page=url;}
void ClientController::pageFailed(){m_ready=false;m_poll.stop();error("Could not open the server. Check its address, connection and certificate.");}
void ClientController::evaluate(const QString&kind,const QJsonObject&r,const QString&script){const auto token=kind+":"+QString::number(m_generation)+":"+QString::number(++m_sequence);m_tasks.insert(token,{kind,r,m_generation});QTimer::singleShot(3000,this,[this,token]{if(!m_tasks.contains(token))return;const auto task=m_tasks.take(token);if(task.kind=="command"){m_commanding=false;reply(task.request,"ACTION_FAILED");pump();}else{m_polling=false;if(++m_misses>=20)error("The server does not provide the supported native client API.");}});emit evaluateRequested(token,script);}
QString ClientController::audioObserverScript()const{
 static const QString body=[](){QFile f(":/wwatcher/audio-observer.js");if(!f.open(QIODevice::ReadOnly))return QString();return QString::fromUtf8(f.readAll());}();
 QUrl origin=m_server;origin.setPath(QString());origin.setQuery(QString());origin.setFragment(QString());
 const auto array=QString::fromUtf8(QJsonDocument(QJsonArray{origin.toString()}).toJson(QJsonDocument::Compact));
 return body+"("+array.mid(1,array.size()-2)+");\n";
}
void ClientController::poll(){if(!m_ready||m_polling||!ownOrigin(m_page))return;m_polling=true;evaluate("snapshot",{},audioObserverScript()+"(()=>{const c=window.wwatcherClient;if(!c)return 'null';c.attach();const s=c.snapshot();const a=window.__wwatcherNativeAudio?.state;if(s.voice&&['asking','denied','system-denied','missing','unavailable','unsupported','failed'].includes(a))s.voice.status='wwatcher:audio:'+a;return JSON.stringify(s);})()");}
QString ClientController::command(const QString&type,const QVariantMap&args){const QString id="qt_"+QString::number(++m_sequence);QJsonObject r=QJsonObject::fromVariantMap(args);if(r.contains("type")||r.contains("version")||r.contains("requestId")){r["requestId"]=id;reply(r,"INVALID_REQUEST");return id;}r["type"]=type;r["version"]=1;r["requestId"]=id;static const QStringList stamped={"source","queueAdd","queuePlay","queueRemove","queueNext","playPause","seek","unlock","retry","resync"};if(stamped.contains(type)&&!r.contains("sourceVersion"))r["sourceVersion"]=m_snapshot["sourceVersion"];
 if(!m_contract.valid("request",r)){reply(r,"INVALID_REQUEST");return id;}if(!m_ready||!ownOrigin(m_page)){reply(r,"OFFLINE");return id;}if(m_queue.size()>=16){reply(r,"ACTION_FAILED");return id;}
 if(QStringList{"create","join","enter","playPause","unlock","voiceToggle"}.contains(type))emit playbackConsent();m_queue.enqueue(r);pump();return id;}
void ClientController::pump(){if(m_commanding||m_queue.isEmpty()||!m_ready)return;auto r=m_queue.dequeue();m_commanding=true;const auto data=QString::fromUtf8(QJsonDocument(r).toJson(QJsonDocument::Compact));evaluate("command",r,"(()=>{const c=window.wwatcherClient;return JSON.stringify(c?c.command("+data+"):null);})()");}
void ClientController::scriptResult(const QString&token,const QString&raw,const QUrl&page){if(!m_tasks.contains(token))return;auto task=m_tasks.value(token);if(task.generation!=m_generation||page!=m_page||!ownOrigin(page))return;auto value=m_contract.parse(task.kind=="command"?"reply":"snapshot",raw.toUtf8());if(task.kind=="command"&&value.isEmpty()&&QStringList{"join","leave"}.contains(task.request["type"].toString()))return;m_tasks.remove(token);if(task.kind=="command"){m_commanding=false;if(task.request["type"]=="preferences"&&(value.isEmpty()||!value["ok"].toBool()))m_uiSyncPending=false;if(value.isEmpty()||value["requestId"]!=task.request["requestId"])reply(task.request,"ACTION_FAILED");else queuedReply(value);pump();}else{m_polling=false;if(!value.isEmpty()&&value["attached"].toBool()){m_snapshot=value;m_misses=0;error("");adoptUiPreferences(value["preferences"].toObject());emit snapshotChanged();syncUiPreferences();}else if(++m_misses>=20)error("The server does not provide the supported native client API.");}}
bool ClientController::share(const QString&path){const auto room=m_snapshot["room"].toObject();if(m_snapshot["route"]!="room"||!QRegularExpression("^/r/[A-Za-z0-9_-]{24}$").match(path).hasMatch()||path!=room["invitePath"].toString()||m_page.path()!=path||!ownOrigin(m_page))return false;QUrl u=m_server;u.setPath(path);u.setQuery(QString());u.setFragment(QString());QGuiApplication::clipboard()->setText(u.toString());return true;}
bool ClientController::requestMicrophone(const QUrl&u){if(m_micPending||!ownOrigin(u)||!ownOrigin(m_page))return false;m_micPending=true;m_microphone=u;QTimer::singleShot(0,this,[this,u]{if(m_micPending)emit microphoneRequested(u.toString());});return true;}
void ClientController::answerMicrophone(bool allow){if(!m_micPending)return;m_micPending=false;emit microphoneDecision(allow&&ownOrigin(m_page)&&ownOrigin(m_microphone));}
bool ClientController::requestExternal(const QUrl&u){if(!u.isValid()||!u.userInfo().isEmpty()||!QStringList{"https","http"}.contains(u.scheme())||u.host().isEmpty()||u.toString().size()>4096)return false;m_external=u;emit externalRequested(u);return true;}
void ClientController::answerExternal(bool allow){auto u=m_external;m_external=QUrl();if(allow&&!u.isEmpty())QDesktopServices::openUrl(u);}
