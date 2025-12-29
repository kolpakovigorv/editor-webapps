#!/bin/sh

# Определение переменных для часто используемых путей
DEPLOY_DIR="../deploy"
WEB_APPS_DIR="web-apps"
EDITORS_SUBDIR="editors"
BASE_PATH="../../"  # Вынесение общей части пути

# Удаление старой директории deploy
rm -r "$DEPLOY_DIR"

OLDPWD=$(pwd) 

cd .. 
npm install
npm run build:desktop:dev
cd "$OLDPWD" 

# Список базовых директорий для поиска
BASE_DIRS="desktopeditors Resources"

# Поиск целевой директории
TARGET_DESKTOP=""
for DIR in $BASE_DIRS; do
    TARGET="${BASE_PATH}${DIR}/${EDITORS_SUBDIR}"
    if [ -d "$TARGET" ]; then
        TARGET_DESKTOP="$TARGET"
        break
    fi
done

# Проверка, была ли найдена целевая директория
if [ -z "$TARGET_DESKTOP" ]; then
    echo "Ошибка: Не удалось найти директорию для размещения результатов."
    exit 1
fi

# Определение переменной для исходной директории
TARGET_DEPLOY="$DEPLOY_DIR/$WEB_APPS_DIR"

# Удаление старых файлов в целевой директории
rm -rf "${TARGET_DESKTOP:?}/${WEB_APPS_DIR:?}"

# Копирование новых файлов в целевую директорию
cp -r "$TARGET_DEPLOY" "$TARGET_DESKTOP"
