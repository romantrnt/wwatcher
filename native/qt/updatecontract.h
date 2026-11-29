#pragma once
#include <QByteArray>
#include <QString>
#include <QVector>
struct SignedUpdate {
 QString tag,name;quint32 code=0;quint64 size=0;QByteArray sha256;
};
QVector<quint32> releaseVersion(const QString&tag);
bool newerRelease(const QString&tag,const QString&installed);
SignedUpdate verifyUpdateManifest(const QByteArray&bytes,const QByteArray&publicKey,const QString&platform);
