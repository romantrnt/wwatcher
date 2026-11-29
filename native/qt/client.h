#pragma once
#include <QObject>
#include <QUrl>
#include <QVariantMap>
#include <QJsonObject>
#include <QQueue>
#include <QHash>
#include <QSet>
#include <QTimer>
#include "roomcontract.h"
#include "version.h"
class ClientController final:public QObject {
 Q_OBJECT
 Q_PROPERTY(QVariantMap snapshot READ snapshot NOTIFY snapshotChanged)
 Q_PROPERTY(QString connectionError READ connectionError NOTIFY connectionErrorChanged)
 Q_PROPERTY(QUrl serverUrl READ serverUrl NOTIFY serverUrlChanged)
 Q_PROPERTY(QString profilePath READ profilePath CONSTANT)
 Q_PROPERTY(QString uiLanguage READ uiLanguage NOTIFY uiPreferencesChanged)
 Q_PROPERTY(QString uiTheme READ uiTheme NOTIFY uiPreferencesChanged)
 Q_PROPERTY(bool uiMotion READ uiMotion NOTIFY uiPreferencesChanged)
 Q_PROPERTY(QString uiThemeMode READ uiThemeMode NOTIFY uiPreferencesChanged)
 Q_PROPERTY(QString nativeVersion READ nativeVersion CONSTANT)
 Q_PROPERTY(QString userAgentSuffix READ userAgentSuffix CONSTANT)
public:
 explicit ClientController(const QString&profile,QObject*parent=nullptr);
 QVariantMap snapshot()const{return m_snapshot.toVariantMap();} QString connectionError()const{return m_error;} QUrl serverUrl()const{return m_server;}
 QString profilePath()const{return m_profile;} QString nativeVersion()const{return WWATCHER_VERSION;} QString userAgentSuffix()const{return " wwatcher/desktop";}
 bool uiMotion()const{return m_uiMotion;}
 QString uiLanguage()const{return m_uiLanguage;} QString uiTheme()const; QString uiThemeMode()const{return m_themeMode;}
 Q_INVOKABLE void setUiMotion(bool enabled);
 Q_INVOKABLE bool setUiLanguage(const QString&language);
 Q_INVOKABLE bool setUiThemeMode(const QString&mode);
 Q_INVOKABLE QString command(const QString&type,const QVariantMap&args={});
 Q_INVOKABLE bool connectServer(const QUrl&url);
 Q_INVOKABLE bool ownOrigin(const QUrl&url)const;
 Q_INVOKABLE bool share(const QString&invitePath);
 Q_INVOKABLE void pageNavigationRequested(const QUrl&url){acknowledgeNavigation(url);}
 Q_INVOKABLE void pageStarted(const QUrl&url);
 Q_INVOKABLE void pageReady(const QUrl&url);
 Q_INVOKABLE void pageLocationChanged(const QUrl&url);
 Q_INVOKABLE void pageFailed();
 void engineUnavailable(){error("Microsoft Edge WebView2 Runtime is required. Install it and restart wwatcher.");}
 Q_INVOKABLE void scriptResult(const QString&ticket,const QString&json,const QUrl&page);
 Q_INVOKABLE bool requestMicrophone(const QUrl&origin);
 Q_INVOKABLE void answerMicrophone(bool allow);
 Q_INVOKABLE bool requestExternal(const QUrl&url);
 Q_INVOKABLE void answerExternal(bool allow);
 Q_INVOKABLE void notifyFullscreen(bool enabled){emit fullscreenRequested(enabled);}
signals:
 void uiPreferencesChanged();
 void snapshotChanged();void connectionErrorChanged();void serverUrlChanged();void reloadRequested();
 void actionFinished(QVariantMap reply);void evaluateRequested(QString ticket,QString script);
 void playbackConsent();void microphoneRequested(QString origin);void microphoneDecision(bool allow);
 void externalRequested(QUrl url);void fullscreenRequested(bool enabled);
private:
 struct Task{QString kind;QJsonObject request;quint64 generation;};
 QString m_uiLanguage="ru",m_themeMode="system"; bool m_uiMotion=true; bool m_haveLanguage=false,m_haveTheme=false,m_uiSyncPending=false; QJsonObject m_config;
 QString m_profile,m_error;QUrl m_server,m_page,m_microphone,m_external;QJsonObject m_snapshot;
 QSet<QString>m_silentRequests;
 RoomContract m_contract;QTimer m_poll;QQueue<QJsonObject> m_queue;QHash<QString,Task>m_tasks;quint64 m_generation=0,m_sequence=0;bool m_ready=false,m_polling=false,m_commanding=false,m_micPending=false;int m_misses=0;
 void saveConfig();void syncUiPreferences();void adoptUiPreferences(const QJsonObject&preferences);
 QString audioObserverScript()const;
 void acknowledgeNavigation(const QUrl&url);
 void error(const QString&message);void reset();void poll();void pump();void evaluate(const QString&kind,const QJsonObject&request,const QString&script);void reply(const QJsonObject&request,const QString&code);void queuedReply(const QJsonObject&value);
};
