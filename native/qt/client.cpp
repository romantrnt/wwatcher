#include "client.h"
#include <QFile>
#include <QDir>
#include <QSaveFile>
#include <QGuiApplication>
#include <QClipboard>
#include <QDesktopServices>
#include <QJsonArray>
static QByteArray schema(){QFile f(":/wwatcher/room-client-v1.schema.json");if(!f.open(QIODevice::ReadOnly))qFatal("Room contract unavailable");return f.readAll();}
static bool validServer(const QUrl&u){return u.isValid()&&!u.host().isEmpty()&&u.userInfo().isEmpty()&&u.toString().size()<=4096&&(u.scheme()=="https"||(u.scheme()=="http"&&(u.host()=="localhost"||u.host()=="127.0.0.1"||u.host()=="::1")));}
ClientController::ClientController(const QString&p,QObject*parent):QObject(parent),m_profile(p),m_contract(schema()){
 QDir().mkpath(p);QFile::setPermissions(p,QFileDevice::ReadOwner|QFileDevice::WriteOwner|QFileDevice::ExeOwner);m_poll.setInterval(500);connect(&m_poll,&QTimer::timeout,this,&ClientController::poll);
 QFile f(p+"/server.json");if(f.open(QIODevice::ReadOnly))m_server=QUrl(QJsonDocument::fromJson(f.readAll()).object()["server"].toString());if(!validServer(m_server))m_server=QUrl("https://170.168.16.240/");
}
bool ClientController::ownOrigin(const QUrl&u)const{return validServer(u)&&u.scheme()==m_server.scheme()&&u.host().compare(m_server.host(),Qt::CaseInsensitive)==0&&u.port(u.scheme()=="https"?443:80)==m_server.port(m_server.scheme()=="https"?443:80);}
void ClientController::error(const QString&s){if(m_error==s)return;m_error=s;emit connectionErrorChanged();}
void ClientController::queuedReply(const QJsonObject&o){auto map=o.toVariantMap();QTimer::singleShot(0,this,[this,map]{emit actionFinished(map);});}
void ClientController::reply(const QJsonObject&r,const QString&code){queuedReply({{"version",1},{"requestId",r["requestId"]},{"ok",false},{"code",code},{"message",""},{"pending",false}});}
void ClientController::reset(){++m_generation;m_ready=false;m_poll.stop();for(const auto&t:m_tasks)if(t.kind=="command")reply(t.request,"OFFLINE");while(!m_queue.isEmpty())reply(m_queue.dequeue(),"OFFLINE");m_tasks.clear();m_polling=m_commanding=false;m_snapshot={};emit snapshotChanged();if(m_micPending){m_micPending=false;emit microphoneDecision(false);}}
bool ClientController::connectServer(const QUrl&url){if(!validServer(url)){error("Use an HTTPS server address, or local loopback HTTP.");return false;}reset();m_server=url;m_page=QUrl();error("");QSaveFile f(m_profile+"/server.json");if(f.open(QIODevice::WriteOnly)){f.setPermissions(QFileDevice::ReadOwner|QFileDevice::WriteOwner);f.write(QJsonDocument(QJsonObject{{"server",url.toString()}}).toJson(QJsonDocument::Compact));f.commit();}emit serverUrlChanged();emit reloadRequested();return true;}
void ClientController::pageStarted(const QUrl&url){reset();m_page=url;error("");}
void ClientController::pageReady(const QUrl&url){if(!ownOrigin(url)){pageFailed();return;}m_page=url;m_ready=true;m_misses=0;error("");m_poll.start();poll();}
void ClientController::pageLocationChanged(const QUrl&url){if(ownOrigin(url))m_page=url;}
void ClientController::pageFailed(){m_ready=false;m_poll.stop();error("Could not open the server. Check its address, connection and certificate.");}
void ClientController::evaluate(const QString&kind,const QJsonObject&r,const QString&script){const auto token=kind+":"+QString::number(m_generation)+":"+QString::number(++m_sequence);m_tasks.insert(token,{kind,r,m_generation});QTimer::singleShot(3000,this,[this,token]{if(!m_tasks.contains(token))return;const auto task=m_tasks.take(token);if(task.kind=="command"){m_commanding=false;reply(task.request,"ACTION_FAILED");pump();}else{m_polling=false;if(++m_misses>=20)error("The server does not provide the supported native client API.");}});emit evaluateRequested(token,script);}
void ClientController::poll(){if(!m_ready||m_polling||!ownOrigin(m_page))return;m_polling=true;evaluate("snapshot",{},"(()=>{const c=window.wwatcherClient;if(!c)return 'null';c.attach();return JSON.stringify(c.snapshot());})()");}
QString ClientController::command(const QString&type,const QVariantMap&args){const QString id="qt_"+QString::number(++m_sequence);QJsonObject r=QJsonObject::fromVariantMap(args);if(r.contains("type")||r.contains("version")||r.contains("requestId")){r["requestId"]=id;reply(r,"INVALID_REQUEST");return id;}r["type"]=type;r["version"]=1;r["requestId"]=id;static const QStringList stamped={"source","queueAdd","queuePlay","queueRemove","queueNext","playPause","seek","unlock","retry","resync"};if(stamped.contains(type)&&!r.contains("sourceVersion"))r["sourceVersion"]=m_snapshot["sourceVersion"];
 if(!m_contract.valid("request",r)){reply(r,"INVALID_REQUEST");return id;}if(!m_ready||!ownOrigin(m_page)){reply(r,"OFFLINE");return id;}if(m_queue.size()>=16){reply(r,"ACTION_FAILED");return id;}
 if(QStringList{"create","join","enter","playPause","unlock","voiceToggle"}.contains(type))emit playbackConsent();m_queue.enqueue(r);pump();return id;}
void ClientController::pump(){if(m_commanding||m_queue.isEmpty()||!m_ready)return;auto r=m_queue.dequeue();m_commanding=true;const auto data=QString::fromUtf8(QJsonDocument(r).toJson(QJsonDocument::Compact));evaluate("command",r,"(()=>{const c=window.wwatcherClient;return JSON.stringify(c?c.command("+data+"):null);})()");}
void ClientController::scriptResult(const QString&token,const QString&raw,const QUrl&page){if(!m_tasks.contains(token))return;auto task=m_tasks.take(token);if(task.generation!=m_generation||page!=m_page||!ownOrigin(page))return;auto value=m_contract.parse(task.kind=="command"?"reply":"snapshot",raw.toUtf8());if(task.kind=="command"){m_commanding=false;if(value.isEmpty()||value["requestId"]!=task.request["requestId"])reply(task.request,"ACTION_FAILED");else queuedReply(value);pump();}else{m_polling=false;if(!value.isEmpty()&&value["attached"].toBool()){m_snapshot=value;m_misses=0;error("");emit snapshotChanged();}else if(++m_misses>=20)error("The server does not provide the supported native client API.");}}
bool ClientController::share(const QString&path){const auto room=m_snapshot["room"].toObject();if(m_snapshot["route"]!="room"||!QRegularExpression("^/r/[A-Za-z0-9_-]{24}$").match(path).hasMatch()||path!=room["invitePath"].toString()||m_page.path()!=path||!ownOrigin(m_page))return false;QUrl u=m_server;u.setPath(path);u.setQuery(QString());u.setFragment(QString());QGuiApplication::clipboard()->setText(u.toString());return true;}
bool ClientController::requestMicrophone(const QUrl&u){if(m_micPending||!ownOrigin(u)||!ownOrigin(m_page))return false;m_micPending=true;m_microphone=u;QTimer::singleShot(0,this,[this,u]{if(m_micPending)emit microphoneRequested(u.toString());});return true;}
void ClientController::answerMicrophone(bool allow){if(!m_micPending)return;m_micPending=false;emit microphoneDecision(allow&&ownOrigin(m_page)&&ownOrigin(m_microphone));}
bool ClientController::requestExternal(const QUrl&u){if(!u.isValid()||!u.userInfo().isEmpty()||!QStringList{"https","http"}.contains(u.scheme())||u.host().isEmpty()||u.toString().size()>4096)return false;m_external=u;emit externalRequested(u);return true;}
void ClientController::answerExternal(bool allow){auto u=m_external;m_external=QUrl();if(allow&&!u.isEmpty())QDesktopServices::openUrl(u);}
