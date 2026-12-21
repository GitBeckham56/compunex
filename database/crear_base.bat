@echo off
REM 
REM  
REM 
REM

set ISQL="C:\Program Files\Firebird\Firebird_5_0\isql.exe"
set CLAVE=masterkey
set DB=localhost:C:\MisBD\COMPUNEX.FDB

cd /d "%~dp0"

echo.
echo [0/5] Creando la base de datos...
%ISQL% -b -user SYSDBA -password %CLAVE% -ch UTF8 -i 00_crear_base_de_datos.sql || goto error

echo [1/5] Tablas...
%ISQL% -b -user SYSDBA -password %CLAVE% -ch UTF8 %DB% -i V1__tablas.sql || goto error

echo [2/5] Indices y vistas...
%ISQL% -b -user SYSDBA -password %CLAVE% -ch UTF8 %DB% -i V2__indices_y_vistas.sql || goto error

echo [3/5] Procedimientos y triggers...
%ISQL% -b -user SYSDBA -password %CLAVE% -ch UTF8 %DB% -i V3__procedimientos_y_triggers.sql || goto error

echo [4/5] Seguridad: roles y usuarios...
%ISQL% -b -user SYSDBA -password %CLAVE% -ch UTF8 %DB% -i V4__seguridad.sql || goto error

echo [5/5] Datos de prueba...
%ISQL% -b -user SYSDBA -password %CLAVE% -ch UTF8 %DB% -i V5__datos_de_prueba.sql || goto error

echo.
echo ============================================
echo   LISTO: base creada en C:\MisBD\COMPUNEX.FDB
echo ============================================
pause
exit /b 0

:error
echo.
echo ********************************************
echo   ERROR en el paso anterior. Copia el
echo   mensaje de arriba y envialo para revisarlo.
echo ********************************************
pause
exit /b 1
