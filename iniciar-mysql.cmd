@echo off
setlocal
title MySQL - Mercadinho Cesta Certa (porta 3307)

rem =====================================================================
rem  MySQL local do projeto (porta 3307, usuario root SEM senha).
rem  Usa o MySQL Server 8.0 ja instalado, com uma pasta de dados propria
rem  (mysql-local\data). Nao altera o servico MySQL80 da maquina.
rem  Mantenha esta janela aberta enquanto usa o sistema. Ctrl+C para parar.
rem =====================================================================

set "MYSQLD=C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqld.exe"
set "BASE=%~dp0mysql-local"
set "DATA=%BASE%\data"

if not exist "%MYSQLD%" (
  echo [ERRO] mysqld.exe nao encontrado em:
  echo        %MYSQLD%
  echo Ajuste a variavel MYSQLD neste arquivo para o caminho do seu MySQL Server.
  pause
  exit /b 1
)

netstat -ano | findstr /R /C:":3307 .*LISTENING" >nul
if not errorlevel 1 (
  echo O MySQL do projeto ja esta rodando na porta 3307. Nada a fazer.
  echo Se quiser reinicia-lo, feche a outra janela do MySQL primeiro.
  pause
  exit /b 0
)

if not exist "%DATA%\mysql" (
  echo Primeira execucao: criando a pasta de dados do MySQL...
  if not exist "%BASE%" mkdir "%BASE%"
  "%MYSQLD%" --no-defaults --initialize-insecure --datadir="%DATA%"
  if errorlevel 1 (
    echo [ERRO] Falha ao inicializar o MySQL.
    pause
    exit /b 1
  )
  echo Pasta de dados criada. Depois rode "npm run db:setup" na pasta backend.
)

echo.
echo  MySQL do Mercadinho Cesta Certa rodando em localhost:3307
echo  Mantenha esta janela ABERTA. Para parar: Ctrl+C
echo.
"%MYSQLD%" --no-defaults --datadir="%DATA%" --port=3307 --mysqlx=OFF --console --character-set-server=utf8mb4 --collation-server=utf8mb4_0900_ai_ci
