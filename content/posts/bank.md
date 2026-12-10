+++ 
draft = false
date = 2025-11-25T23:28:19Z
title = "Bank Machine - HackTheBox"
kind = "machine"
os = "Linux"
difficulty = "Easy"
description = "Writeup de Bank (HTB, Easy): enumeración DNS y fuzzing web, acceso al panel por open redirect, subida de una webshell evadiendo el filtro de imágenes y escalada con un binario SUID no estándar."
slug = ""
authors = []
tags = ["OpenRedirect", "DNSleakInformation", "ffuf", "fuzz", "curl", "WEB", "Port80"]
categories = []
externalLink = ""
series = []
+++

# Enumeración Nmap
**Comando:**
```bash
nmap -p- --open -sS -vvv --min-rate 5000 -n -Pn 10.10.11.35 -oG allPorts
```
<img alt="Captura de Bank Machine: Enumeración Nmap" width="440" height="113" decoding="async" src="/images/Pasted image 20250327224124.png" style="width:100%; height:auto; display:block; margin:auto;">
Como trabajamos con HackTheBox, asumiremos el dominio bank.htb

Agregándolo en nuestro /etc/hosts
<img alt="Captura de Bank Machine: Enumeración Nmap" width="306" height="54" loading="lazy" decoding="async" src="/images/Pasted image 20250327224258.png" style="width:100%; height:auto; display:block; margin:auto;">
Luego como tenemos el puerto 53 asociado a DNS
<img alt="Captura de Bank Machine: Enumeración Nmap" width="756" height="55" loading="lazy" decoding="async" src="/images/Pasted image 20250327224406.png" style="width:100%; height:auto; display:block; margin:auto;">
utilizamos el siguiente comando para recopilar información de demás servidores
**Comando:**
```bash
dig any @10.10.10.29 bank.htb
```
Teniendo como respuesta un posible subdominio "chris.bank.htb" en la siguiente sección:
<img alt="Captura de Bank Machine: Enumeración Nmap" width="1057" height="120" loading="lazy" decoding="async" src="/images/Pasted image 20250327224712.png" style="width:100%; height:auto; display:block; margin:auto;">
Lo agregamos a nuestro /etc/hosts
<img alt="Captura de Bank Machine: Enumeración Nmap" width="413" height="39" loading="lazy" decoding="async" src="/images/Pasted image 20250327224812.png" style="width:100%; height:auto; display:block; margin:auto;">
# Enumeración puerto HTTP 80
en http://chris.bank.htb tenemos una página de apache por default
<img alt="Captura de Bank Machine: Enumeración puerto HTTP 80" width="888" height="796" loading="lazy" decoding="async" src="/images/Pasted image 20250327225020.png" style="width:100%; height:auto; display:block; margin:auto;">Mientras en http://bank.htb solamente tenemos un login
<img alt="Captura de Bank Machine: Enumeración puerto HTTP 80" width="895" height="460" loading="lazy" decoding="async" src="/images/Pasted image 20250327225051.png" style="width:100%; height:auto; display:block; margin:auto;">
# Opción 1 (Open Redirect):
#OpenRedirect 
Al entrar a http://bank.htb nos lleva al login, siendo un login.php
<img alt="Captura de Bank Machine: Opción 1 (Open Redirect)" width="226" height="39" loading="lazy" decoding="async" src="/images/Pasted image 20250327230023.png" style="width:100%; height:auto; display:block; margin:auto;">
Por tanto fuzzeamos la página buscando archivos .php
**Comando:**
```bash
ffuf -u http://bank.htb/FUZZ.php -w /usr/share/wordlists/seclists/Discovery/Web-Content/directory-list-2.3-medium.txt -fs 7322 -t 120
```
Descubrimos 3 archivos disponibles (recordar que son archivos php), teniendo la ruta support con el código de estado 302, posible redirect
<img alt="Captura de Bank Machine: Opción 1 (Open Redirect)" width="908" height="94" loading="lazy" decoding="async" src="/images/Pasted image 20250327230304.png" style="width:100%; height:auto; display:block; margin:auto;">
por tanto intentamos acceder a la ruta http://bank.htb/support.php
y nos redirige a la página de login
<img alt="Captura de Bank Machine: Opción 1 (Open Redirect)" width="301" height="40" loading="lazy" decoding="async" src="/images/Pasted image 20250327230522.png" style="width:100%; height:auto; display:block; margin:auto;">

Para evitar el redirect utilizaremos burpsuite de la siguiente manera
<img alt="Captura de Bank Machine: Opción 1 (Open Redirect)" width="899" height="600" loading="lazy" decoding="async" src="/images/Pasted image 20250327231451.png" style="width:100%; height:auto; display:block; margin:auto;">
Cambiamos 302 Found por 200 OK en Response header

Ahora vamos a http://bank.htb/support.php
y se realiza con éxito el Open Redirect
<img alt="Captura de Bank Machine: Opción 1 (Open Redirect)" width="777" height="553" loading="lazy" decoding="async" src="/images/Pasted image 20250327231607.png" style="width:100%; height:auto; display:block; margin:auto;">

# Opción 2:

Comenzamos el fuzzeo en http://bank.htb para descubrir carpetas con la herramienta FFUF
**Comando:**
```bash
ffuf -u http://bank.htb/FUZZ -w /usr/share/wordlists/seclists/Discovery/Web-Content/directory-list-2.3-medium.txt -fs 7322 -t 120
```

Descubrimos 5 rutas disponibles
<img alt="Captura de Bank Machine: Opción 2" width="884" height="114" loading="lazy" decoding="async" src="/images/Pasted image 20250327225631.png" style="width:100%; height:auto; display:block; margin:auto;">

La ruta uploads es interesante, al momento de tener alguna vía de subir archivos podemos consultar por ese directorio para poder apuntar al archivo subido

en cuanto a otra ruta interesante es http://bank.htb/balance-transfer
<img alt="Captura de Bank Machine: Opción 2" width="842" height="721" loading="lazy" decoding="async" src="/images/Pasted image 20250327231831.png" style="width:100%; height:auto; display:block; margin:auto;">
Teniendo una lista interminable de archivos, descargando uno al azar nos encontramos con lo siguiente
<img alt="Captura de Bank Machine: Opción 2" width="1140" height="256" loading="lazy" decoding="async" src="/images/Pasted image 20250327231908.png" style="width:100%; height:auto; display:block; margin:auto;">
Un reporte con datos personales, incluyendo email y contraseñas, lamentablemente estos datos están encriptados, como tenemos muchos datos con un peso similar buscamos poder filtrar por el peso del archivo para ver si hay algo interesante
Por tanto usamos curl para esto

<img alt="Captura de Bank Machine: Opción 2" width="1388" height="112" loading="lazy" decoding="async" src="/images/Pasted image 20250327233104.png" style="width:100%; height:auto; display:block; margin:auto;">
Tratamos la salida para quedarnos solo con el identificador .acc y el peso del archivo y lo guardamos en un texto.txt

Luego con grep filtramos los datos de la siguiente manera
<img alt="Captura de Bank Machine: Opción 2" width="904" height="189" loading="lazy" decoding="async" src="/images/Pasted image 20250327233532.png" style="width:100%; height:auto; display:block; margin:auto;">
y encontramos un archivo que pesa 257
lo descargamos para ver su contenido
<img alt="Captura de Bank Machine: Opción 2" width="347" height="286" loading="lazy" decoding="async" src="/images/Pasted image 20250327233959.png" style="width:100%; height:auto; display:block; margin:auto;">
Teniendo Email chris@bank.htb
y Password: !##HTBB4nkP4ssw0rd!##

ahora podemos irnos a la sección login.php para probar las credenciales obtenidas
<img alt="Captura de Bank Machine: Opción 2" width="575" height="410" loading="lazy" decoding="async" src="/images/Pasted image 20250327234114.png" style="width:100%; height:auto; display:block; margin:auto;">
Entramos éxitosamente
<img alt="Captura de Bank Machine: Opción 2" width="1866" height="776" loading="lazy" decoding="async" src="/images/Pasted image 20250327234131.png" style="width:100%; height:auto; display:block; margin:auto;">
# File Upload

yendo a la sección support, nos lleva a la página que anteriormente nos llevaba a un redirect http://bank.htb/support.htb
<img alt="Captura de Bank Machine: File Upload" width="1896" height="643" loading="lazy" decoding="async" src="/images/Pasted image 20250327234233.png" style="width:100%; height:auto; display:block; margin:auto;">
La cual nos permite realizar subida de archivos, solamente aceptando imagenes
buscando en el código fuente de la página encontramos lo siguiente:
<img alt="Captura de Bank Machine: File Upload" width="937" height="200" loading="lazy" decoding="async" src="/images/Pasted image 20250327234343.png" style="width:100%; height:auto; display:block; margin:auto;">
una nota diciendo que las extensiones .htb son válidas y aceptadas para correr aplicaciones .php

por tanto probamos a subir una reverseshell en php de pentestMonkey, guardando el archivo como reverse.htb
<img alt="Captura de Bank Machine: File Upload" width="277" height="398" loading="lazy" decoding="async" src="/images/Pasted image 20250327235115.png" style="width:100%; height:auto; display:block; margin:auto;">
<img alt="Captura de Bank Machine: File Upload" width="477" height="323" loading="lazy" decoding="async" src="/images/Pasted image 20250327235128.png" style="width:100%; height:auto; display:block; margin:auto;">
 Y conseguimos subirlo exitosamente,
 como antes encontramos la ruta http://bank.htb/uploads
<img alt="Captura de Bank Machine: File Upload" width="884" height="114" loading="lazy" decoding="async" src="/images/Pasted image 20250327225631.png" style="width:100%; height:auto; display:block; margin:auto;">
nos ponemos en escucha con
**Comando:**
```bash
nc -nlvp 4444
```
y nos dirigimos a la ruta http://bank.htb/uploads/reverse.htb
y nos dan una shell interactiva
<img alt="Captura de Bank Machine: File Upload" width="1310" height="292" loading="lazy" decoding="async" src="/images/Pasted image 20250327235918.png" style="width:100%; height:auto; display:block; margin:auto;">
hacemos el tratamiento de tty respectivo
```bash
script /dev/null -c bash
ctrl+z
stty raw -echo; fg
reset xterm
export TERM=xterm
export SHELL=bash
stty rows 40 columns 140
```

# Escalada de privilegios

Obtenemos la flag de bajos privilegios
<img alt="Captura de Bank Machine: Escalada de privilegios" width="497" height="87" loading="lazy" decoding="async" src="/images/Pasted image 20250328000238.png" style="width:100%; height:auto; display:block; margin:auto;">

Despues de analizar vías potenciales al buscar archivos con privilegios SUID tenemos lo siguiente
**Comando:**
```bash
find / -perm -4000 2>/dev/null
```
<img alt="Captura de Bank Machine: Escalada de privilegios" width="828" height="583" loading="lazy" decoding="async" src="/images/Pasted image 20250328001844.png" style="width:100%; height:auto; display:block; margin:auto;">
El archivo /var/htb/bin/emergency no es común, y su propietario es root
<img alt="Captura de Bank Machine: Escalada de privilegios" width="804" height="83" loading="lazy" decoding="async" src="/images/Pasted image 20250328002007.png" style="width:100%; height:auto; display:block; margin:auto;">
Por tanto corremos el archivo para ver qué hace
<img alt="Captura de Bank Machine: Escalada de privilegios" width="906" height="151" loading="lazy" decoding="async" src="/images/Pasted image 20250328002050.png" style="width:100%; height:auto; display:block; margin:auto;">
Y nos da una consola con el usuario root, por tanto ahora nos dirigimos a leer la flag de root y pwneamos la máquina
<img alt="Captura de Bank Machine: Escalada de privilegios" width="438" height="57" loading="lazy" decoding="async" src="/images/Pasted image 20250328002152.png" style="width:100%; height:auto; display:block; margin:auto;">
