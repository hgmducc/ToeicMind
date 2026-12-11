@echo off
chcp 65001 >nul
mkdir image 2>nul
mkdir audio 2>nul
curl.exe -L -f -o "audio\preview-1791233446874.mp3" "https://odlnhfaygiotcyehuysw.supabase.co/storage/v1/object/public/mock-test-media/dautoeic/a2/2855b0e1-f13c-453c-81e5-9f8e36864d9c/preview-1791233446874.mp3"
echo Xong.
pause
