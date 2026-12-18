cmake_minimum_required(VERSION 3.14)

project(Messages)

include(platform/flutter)

add_flutter_app(Messages
                INCREMENTAL
                KPA
                KPA_DEVELOPER_ID lk
                KPA_ICON resources/icons/sms.png
                KPA_LOCALE resources/locale/names)
