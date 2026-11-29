#include "updatecontract.h"
#include <QRegularExpression>
#include <QCryptographicHash>
#include <stdexcept>
#include <algorithm>
#ifdef Q_OS_WIN
#include <windows.h>
#include <wincrypt.h>
#include <bcrypt.h>
#else
#include <openssl/pem.h>
#include <openssl/evp.h>
#include <openssl/rsa.h>
#endif
static void require(bool ok,const char*message){if(!ok)throw std::runtime_error(message);}
QVector<quint32> releaseVersion(const QString&tag){
 const auto m=QRegularExpression("^v(0|[1-9][0-9]{0,7})\\.(0|[1-9][0-9]{0,7})\\.(0|[1-9][0-9]{0,7})(?:-(alpha|beta|rc)\\.(0|[1-9][0-9]{0,7}))?$").match(tag);
 if(!m.hasMatch())return {};return {m.captured(1).toUInt(),m.captured(2).toUInt(),m.captured(3).toUInt(),m.captured(4).isEmpty()?3u:quint32(QStringList{"alpha","beta","rc"}.indexOf(m.captured(4))),m.captured(5).toUInt()};
}
bool newerRelease(const QString&tag,const QString&installed){const auto a=releaseVersion(tag),b=releaseVersion(installed);if(a.isEmpty()||b.isEmpty()||(b[3]==3&&a[3]!=3))return false;return std::lexicographical_compare(b.begin(),b.end(),a.begin(),a.end());}
static bool signatureValid(const QByteArray&data,const QByteArray&signature,const QByteArray&pem){
#ifdef Q_OS_WIN
 DWORD derSize=0;if(!CryptStringToBinaryA(pem.constData(),DWORD(pem.size()),CRYPT_STRING_BASE64HEADER,nullptr,&derSize,nullptr,nullptr))return false;
 QByteArray der(derSize,Qt::Uninitialized);if(!CryptStringToBinaryA(pem.constData(),DWORD(pem.size()),CRYPT_STRING_BASE64HEADER,reinterpret_cast<BYTE*>(der.data()),&derSize,nullptr,nullptr))return false;
 CERT_PUBLIC_KEY_INFO*info=nullptr;DWORD infoSize=0;
 if(!CryptDecodeObjectEx(X509_ASN_ENCODING,X509_PUBLIC_KEY_INFO,reinterpret_cast<const BYTE*>(der.constData()),derSize,CRYPT_DECODE_ALLOC_FLAG,nullptr,&info,&infoSize))return false;
 BCRYPT_KEY_HANDLE key=nullptr;const bool imported=CryptImportPublicKeyInfoEx2(X509_ASN_ENCODING,info,0,nullptr,&key);LocalFree(info);if(!imported)return false;
 auto hash=QCryptographicHash::hash(data,QCryptographicHash::Sha256);BCRYPT_PKCS1_PADDING_INFO padding{BCRYPT_SHA256_ALGORITHM};
 const auto status=BCryptVerifySignature(key,&padding,reinterpret_cast<PUCHAR>(hash.data()),ULONG(hash.size()),reinterpret_cast<PUCHAR>(const_cast<char*>(signature.constData())),ULONG(signature.size()),BCRYPT_PAD_PKCS1);BCryptDestroyKey(key);return status==0;
#else
 BIO*bio=BIO_new_mem_buf(pem.constData(),int(pem.size()));if(!bio)return false;EVP_PKEY*key=PEM_read_bio_PUBKEY(bio,nullptr,nullptr,nullptr);BIO_free(bio);if(!key)return false;
 EVP_MD_CTX*ctx=EVP_MD_CTX_new();EVP_PKEY_CTX*pctx=nullptr;bool valid=ctx&&EVP_DigestVerifyInit(ctx,&pctx,EVP_sha256(),nullptr,key)==1&&EVP_PKEY_CTX_set_rsa_padding(pctx,RSA_PKCS1_PADDING)==1&&EVP_DigestVerify(ctx,reinterpret_cast<const unsigned char*>(signature.constData()),size_t(signature.size()),reinterpret_cast<const unsigned char*>(data.constData()),size_t(data.size()))==1;
 if(ctx)EVP_MD_CTX_free(ctx);EVP_PKEY_free(key);return valid;
#endif
}
SignedUpdate verifyUpdateManifest(const QByteArray&bytes,const QByteArray&publicKey,const QString&platform){
 require(!bytes.isEmpty()&&bytes.size()<=16384,"Update manifest exceeds size limit.");const auto newline=bytes.indexOf('\n');require(newline>0,"Update signature is missing.");
 const auto encoded=bytes.left(newline),signature=QByteArray::fromBase64(encoded),payload=bytes.mid(newline+1);
 require(signature.size()>=256&&signature.toBase64()==encoded,"Update signature encoding is invalid.");require(signatureValid(payload,signature,publicKey),"Update signature is invalid.");
 const auto match=QRegularExpression("\\Awwatcher-update-v1\\ntag=([^\\n]+)\\ncode=([1-9][0-9]{0,9})\\nlinux_size=([1-9][0-9]{0,9})\\nlinux_sha256=([a-f0-9]{64})\\nwindows_size=([1-9][0-9]{0,9})\\nwindows_sha256=([a-f0-9]{64})\\nandroid_size=([1-9][0-9]{0,9})\\nandroid_sha256=([a-f0-9]{64})\\n\\z").match(QString::fromLatin1(payload));
 require(match.hasMatch(),"Update manifest layout is invalid.");const auto v=releaseVersion(match.captured(1));require(!v.isEmpty(),"Update version is invalid.");
 auto number=[&](int field,quint64 max){const auto value=match.captured(field).toULongLong();require(value>0&&value<=max,"Update size or code is invalid.");return value;};
 SignedUpdate result;result.tag=match.captured(1);result.code=quint32(number(2,2147483647));for(int index:{3,5,7})number(index,512ull*1024*1024);
 const int index=platform=="linux"?3:platform=="windows"?5:0;require(index!=0,"Unsupported update platform.");result.size=number(index,512ull*1024*1024);result.sha256=match.captured(index+1).toLatin1();
 result.name=QString("wwatcher-%1.%2.%3-%4").arg(v[0]).arg(v[1]).arg(v[2]).arg(platform=="linux"?"linux-x86_64.AppImage":"win-x64.exe");return result;
}
