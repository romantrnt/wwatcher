#include <QGuiApplication>
#include <QQmlApplicationEngine>
#include <QQuickStyle>
#include <QQuickWindow>
#include <QSGRendererInterface>
#include <QStandardPaths>
#include <QCommandLineParser>
#include <QFontDatabase>
#include <QIcon>
#ifndef Q_OS_WIN
#include <QtWebEngineQuick/qtwebenginequickglobal.h>
#else
#include "engine/windows/webview.h"
#include <objbase.h>
#endif
#include "client.h"
#include "updater.h"
#include "version.h"
int main(int argc,char**argv){
 QCoreApplication::setAttribute(Qt::AA_ShareOpenGLContexts);
#ifndef Q_OS_WIN
 QQuickWindow::setGraphicsApi(QSGRendererInterface::OpenGL);QtWebEngineQuick::initialize();
#else
 CoInitializeEx(nullptr,COINIT_APARTMENTTHREADED);
#endif
 QGuiApplication app(argc,argv);app.setApplicationName("wwatcher-qt");app.setOrganizationName("wwatcher");app.setApplicationVersion(WWATCHER_VERSION);app.setWindowIcon(QIcon(":/wwatcher/assets/icon.png"));QQuickStyle::setStyle("Fusion");
 QCommandLineParser parser;parser.setApplicationDescription("wwatcher native Qt preview");parser.addHelpOption();parser.addVersionOption();parser.addOption({"server","HTTPS or local loopback room server","url"});parser.addOption({"profile","Separate local profile directory","path"});parser.process(app);
 auto profile=parser.value("profile");if(profile.isEmpty())profile=QStandardPaths::writableLocation(QStandardPaths::AppDataLocation);
 NativeUpdater updater(profile);
 ClientController client(profile);auto server=parser.value("server");if(server.isEmpty())server=qEnvironmentVariable("WWATCHER_URL");if(!server.isEmpty()&&!client.connectServer(QUrl(server)))return 2;
 QFontDatabase::addApplicationFont(":/wwatcher/assets/onest.ttf");int cjk=QFontDatabase::addApplicationFont(":/wwatcher/assets/cjk.ttf");if(cjk>=0){const auto names=QFontDatabase::applicationFontFamilies(cjk);for(const auto&name:names)QFontDatabase::addApplicationFallbackFontFamily(QChar::Script_Han,name);}
#ifdef Q_OS_WIN
 qmlRegisterType<WindowsWebView>("Wwatcher.Native",1,0,"NativeWebView");
#endif
 qmlRegisterSingletonInstance("Wwatcher.Native",1,0,"Client",&client);
 qmlRegisterSingletonInstance("Wwatcher.Native",1,0,"Updates",&updater);
 QQmlApplicationEngine engine;QObject::connect(&engine,&QQmlApplicationEngine::objectCreationFailed,&app,[]{QCoreApplication::exit(1);},Qt::QueuedConnection);engine.loadFromModule("Wwatcher.Native","Main");return app.exec();
}
