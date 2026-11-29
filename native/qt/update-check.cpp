#include "updatecontract.h"
#include <QCoreApplication>
#include <QFile>
#include <QTextStream>
int main(int argc,char**argv){QCoreApplication app(argc,argv);const auto a=app.arguments();if(a.size()!=4)return 2;QFile manifest(a[1]),key(a[2]);if(!manifest.open(QIODevice::ReadOnly)||!key.open(QIODevice::ReadOnly))return 2;try{const auto result=verifyUpdateManifest(manifest.readAll(),key.readAll(),a[3]);QTextStream(stdout)<<result.tag<<" "<<result.code<<"\n";return 0;}catch(const std::exception&e){QTextStream(stderr)<<e.what()<<"\n";return 1;}}
