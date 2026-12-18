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
