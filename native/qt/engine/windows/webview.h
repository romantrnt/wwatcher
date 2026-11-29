#pragma once
#include <QQuickItem>
#include <memory>
#include "client.h"
class WindowsWebView : public QQuickItem {
 Q_OBJECT
 Q_PROPERTY(ClientController* client READ client WRITE setClient NOTIFY clientChanged)
public:
 explicit WindowsWebView(QQuickItem* parent=nullptr);
 ~WindowsWebView() override;
 ClientController* client()const;
 void setClient(ClientController* client);
signals:
 void clientChanged();
private:
 struct State;
 std::unique_ptr<State> d;
 void tick();void initialize();void configure();void navigate();
 void evaluate(const QString&ticket,const QString&script);
};
