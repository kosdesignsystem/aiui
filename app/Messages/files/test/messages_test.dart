import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:messages/chrome.dart';
import 'package:messages/main.dart';
import 'package:messages/model.dart';

void main() {
  test('The port keeps all source conversations and the long demo chat', () {
    final threads = initialThreads();
    expect(threads.length, 33);
    final phone = threads.singleWhere((t) => t.id == 'phone86');
    expect(phone.messages.length, 22);
    expect(phone.messages.last.text, charger);
  });

  testWidgets('Gray DS surfaces stop scrolling at the opaque controls', (tester) async {
    tester.view.physicalSize = const Size(360, 800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(const MessagesApplication(previewFrame: false));
    await tester.pumpAndSettle();

    void expectNoEffects() {
      expect(find.byType(ScrollEdge), findsNothing);
      expect(find.byType(BackdropFilter), findsNothing);
      expect(find.byWidgetPredicate((widget) {
        final decoration = widget is DecoratedBox ? widget.decoration
          : widget is Container ? widget.decoration : null;
        return decoration is BoxDecoration && decoration.gradient != null;
      }), findsNothing);
    }
    final inbox = find.byKey(const ValueKey('inbox-content-panel'));
    expect(tester.getRect(inbox), const Rect.fromLTRB(0, 212, 360, 752));
    expect(tester.widget<DsContentPanel>(inbox).rounded, isTrue);
    expectNoEffects();
    final search = find.byWidgetPredicate((widget) => widget is SmsField && widget.hint == 'Поиск');
    final searchBounds = tester.getRect(search);
    await tester.dragFrom(const Offset(40, 600), const Offset(0, -200));
    await tester.pumpAndSettle();
    expect(tester.getRect(inbox), const Rect.fromLTRB(0, 212, 360, 752));
    expect(tester.getRect(search), searchBounds);
    expectNoEffects();
    await tester.dragFrom(const Offset(40, 400), const Offset(0, 600));
    await tester.pumpAndSettle();

    await tester.tap(find.byKey(const ValueKey('thread-irina')));
    await tester.pumpAndSettle();
    final header = find.byKey(const ValueKey('chat-header'));
    final panel = find.byKey(const ValueKey('chat-content-panel'));
    final composer = find.byWidgetPredicate((widget) => widget is SmsField && widget.hint == 'Сообщение');
    expect(tester.getRect(header), const Rect.fromLTRB(0, 40, 360, 120));
    expect(tester.widget<Container>(header).color, surface);
    expect(tester.getRect(panel), const Rect.fromLTRB(0, 120, 360, 680));
    expect(tester.widget<DsContentPanel>(panel).rounded, isTrue);
    expect(tester.getRect(composer), const Rect.fromLTRB(12, 692, 348, 752));
    expect(tester.getRect(find.byType(NavigationChrome)).top, 752);
    final backButton = find.byWidgetPredicate((widget) => widget is GlyphButton && widget.label == 'Назад');
    expect(tester.widget<GlyphButton>(backButton).background, controlSurface);
    expectNoEffects();

    await tester.tap(find.byKey(const ValueKey('Сообщение')));
    await tester.pumpAndSettle();
    expect(find.byType(PrototypeKeyboard), findsOneWidget);
    expect(tester.getRect(panel).bottom, tester.getRect(composer).top - 12);
    expectNoEffects();
    expect(tester.takeException(), isNull);
  });

  testWidgets('Variant switching preserves the conversation, compact header and keyboard', (tester) async {
    tester.view.physicalSize = const Size(360, 800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(const MessagesApplication(previewFrame: false));
    await tester.pumpAndSettle();

    await tester.tap(find.byKey(const ValueKey('thread-irina')));
    await tester.pumpAndSettle();
    final header = find.byKey(const ValueKey('chat-header'));
    expect(tester.getSize(header).height, 80);
    expect(find.text('Виноградова Ирина'), findsOneWidget);
    expect(find.byType(BackdropFilter), findsNothing);

    await tester.tap(find.byKey(const ValueKey('variant-blur')));
    await tester.pumpAndSettle();
    expect(tester.getSize(header).height, 48);
    expect(tester.getTopLeft(header).dy, 40);
    expect(find.byType(BackdropFilter), findsNWidgets(2));

    await tester.tap(find.byKey(const ValueKey('variant-gradient')));
    await tester.pumpAndSettle();
    expect(tester.getSize(header).height, 48);
    expect(find.byType(BackdropFilter), findsNothing);
    expect(find.text('Виноградова Ирина'), findsOneWidget);

    await tester.tap(find.byKey(const ValueKey('Сообщение')));
    await tester.pumpAndSettle();
    expect(find.byType(PrototypeKeyboard), findsOneWidget);
    await tester.tap(find.text('й'));
    await tester.pumpAndSettle();
    final input = tester.widget<TextField>(find.byKey(const ValueKey('Сообщение')));
    expect(input.controller!.text, 'й');

    await tester.tap(find.byKey(const ValueKey('variant-gray')));
    await tester.pumpAndSettle();
    expect(tester.getSize(header).height, 80);
    expect(input.controller!.text, 'й');
    expect(find.byType(PrototypeKeyboard), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
