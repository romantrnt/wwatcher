#pragma once
#include <QObject>
#include <QNetworkAccessManager>
#include <QNetworkReply>
#include <QFile>
#include <QPointer>
#include <QCryptographicHash>
#include <QTemporaryDir>
#include <functional>
#include <memory>
#include "updatecontract.h"
class NativeUpdater final : public QObject {
 Q_OBJECT
 Q_PROPERTY(QString state READ state NOTIFY changed)
 Q_PROPERTY(QString version READ version NOTIFY changed)
 Q_PROPERTY(double progress READ progress NOTIFY changed)
public:
 explicit NativeUpdater(const QString&profile,QObject*parent=nullptr);
 ~NativeUpdater()override;
 QString state()const{return m_state;}QString version()const{return m_plan.tag;}double progress()const{return m_plan.size?double(m_received)/double(m_plan.size):0;}
 Q_INVOKABLE void check();Q_INVOKABLE void download();Q_INVOKABLE void install();Q_INVOKABLE void restart();Q_INVOKABLE void openReleases();
signals:void changed();
private:
 friend class NativeUpdateAcceptance;
 QString m_profile,m_state="idle",m_file;quint32 m_floor=0;quint64 m_received=0;SignedUpdate m_plan;QNetworkAccessManager m_network;QPointer<QNetworkReply>m_reply;
 std::unique_ptr<QTemporaryDir>m_stage;std::unique_ptr<QFile>m_output;QCryptographicHash m_hash{QCryptographicHash::Sha256};
 void setState(const QString&s);void fail();void saveMetadata();void fetch(const QUrl&url,qint64 limit,std::function<void(QByteArray)>done,bool binary=false,int redirects=0);bool verifyFile(const QString&path)const;
};
