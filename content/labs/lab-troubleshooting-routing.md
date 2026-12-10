+++
draft = false
title = "Troubleshooting de Routing: EIGRP, OSPF y BGP"
date = 2026-12-02T12:00:00Z
description = "Diagnóstico por tickets de interfaces, EIGRP named, OSPF multiárea, sesiones BGP, rutas por defecto y summarización."
weight = 16
tags = []
categories = []
slug = ""
authors = []
externalLink = ""
series = []
+++
---
- Tags: #Troubleshooting #EIGRP #OSPF #BGP #Redistribución

---

# Introducción

Este ejercicio practica **troubleshooting por capas y por tickets**. La topología conecta una sede EIGRP/iBGP AS 100 con otra OSPF/iBGP AS 300 a través de un ISP AS 200.

El objetivo es recuperar conectividad sin introducir cambios indiscriminados: verificar primero interfaces y direccionamiento, después vecindades IGP, luego BGP y finalmente redistribución y políticas de routing.

- **R1, R2 y R3**: EIGRP named AS 1 e iBGP AS 100.
- **ISP**: eBGP AS 200.
- **R4, R5 y R6**: iBGP AS 300; OSPF área 0 y área 1.
- **R5**: ABR hacia el área aislada de R6.

Los errores descritos en el desarrollo pertenecen al escenario de diagnóstico: cada intervención identifica un síntoma y aplica una solución concreta.

# Topología

<img alt="Captura de Troubleshooting de Routing: EIGRP, OSPF y BGP: Topología" width="1822" height="695" decoding="async" src="/images/Pasted image 20251027153524.png" style="width:100%; height:auto; display:block; margin:auto;">

# Requerimientos

- Recuperar vecindades EIGRP, OSPF y BGP.
- Ajustar interfaces pasivas y anuncios de red.
- Sumarizar las loopbacks y revisar balanceo EIGRP.
- Restringir el área aislada a una ruta por defecto para destinos externos.
- Ocultar la loopback 66 fuera de su área.
- Exportar el IGP a BGP mediante mapas de rutas.

# Desarrollo

## 1. Interfaces y direccionamiento

Primeramente Verificaremos IPs, interfaces encendidas, y además veremos que están correctamente los puertos que aparecen en el diagrama.

### Interfaz apagada

R1 tiene la interfaz e0/0 y e0/1 apagada

```bash
en
conf t
int e0/0
no shut
ex
int e0/1
no shut
ex
```

### Interfaz mal notificada

<img alt="Captura de Troubleshooting de Routing: EIGRP, OSPF y BGP: Interfaz mal notificada" width="700" height="429" loading="lazy" decoding="async" src="/images/Pasted image 20251027153605.png" style="width:100%; height:auto; display:block; margin:auto;">

<img alt="Captura de Troubleshooting de Routing: EIGRP, OSPF y BGP: Interfaz mal notificada" width="785" height="523" loading="lazy" decoding="async" src="/images/Pasted image 20251027153617.png" style="width:100%; height:auto; display:block; margin:auto;">

- No usaremos e0/1, se utiliza s1/0.
- No usaremos e0/2, se utiliza s1/1.

### R5 interfaz mal

<img alt="Captura de Troubleshooting de Routing: EIGRP, OSPF y BGP: R5 interfaz mal" width="341" height="54" loading="lazy" decoding="async" src="/images/Pasted image 20251027154302.png" style="width:100%; height:auto; display:block; margin:auto;">

```bash
en
conf t
int e0/1
no ip add 192.168.45.5 255.255.255.0
no ip ospf dead-interval 39
shutdown
ex
int se1/0
ip add 192.168.45.5 255.255.255.0
no shut
ex
```

<img alt="Captura de Troubleshooting de Routing: EIGRP, OSPF y BGP: R5 interfaz mal" width="891" height="23" loading="lazy" decoding="async" src="/images/Pasted image 20251027155037.png" style="width:100%; height:auto; display:block; margin:auto;">

```bash
conf t
int e0/2
no ip add 192.168.56.5 255.255.255.0
shutdown
ex
int se1/1
ip add 192.168.56.5 255.255.255.0
no shut
ex
```

### R6 interfaz mal

<img alt="Captura de Troubleshooting de Routing: EIGRP, OSPF y BGP: R6 interfaz mal" width="440" height="57" loading="lazy" decoding="async" src="/images/Pasted image 20251027154603.png" style="width:100%; height:auto; display:block; margin:auto;">

```bash
en
conf t
int e0/2
no ip add 192.168.56.6 255.255.255.0
shutdown
ex
int se1/1
ip add 192.168.56.6 255.255.255.0
no shut
ex
```

## 2. EIGRP named en la sede principal

Vamos a empezar solucionando EIGRP named de esta parte de la red

<img alt="Captura de Troubleshooting de Routing: EIGRP, OSPF y BGP: 2. EIGRP named en la sede principal" width="858" height="684" loading="lazy" decoding="async" src="/images/Pasted image 20251027155341.png" style="width:100%; height:auto; display:block; margin:auto;">

haremos primeramente un show run para buscar error

Encontramos 2 errores en  R1:

1- Están mal declaradas las interfaces pasivas, se declaran todas.

2- Las redes están mal declaradas.

<img alt="Captura de Troubleshooting de Routing: EIGRP, OSPF y BGP: 2. EIGRP named en la sede principal" width="560" height="348" loading="lazy" decoding="async" src="/images/Pasted image 20251027155417.png" style="width:100%; height:auto; display:block; margin:auto;">

SOLUCIÓN: Están mal declaradas las interfaces pasivas, se declaran todas.

**R1**

```bash
conf t
router eigrp TSHOOT
address-family ipv4 unicast autonomous-system 1
af-interface default
no passive-inter
ex
af-interface l1
passive-inter
ex
af-interface l11
passive-inter
ex
```

SOLUCIÓN: Las redes están mal declaradas.

**R1**

```bash
conf t
router eigrp TSHOOT
address-family ipv4 unicast autonomous-system 1
no network 192.168.12.0 0.0.0.0
no network 192.168.13.0 0.0.0.0
network 192.168.12.1 0.0.0.0
network 192.168.13.1 0.0.0.0
ex
```

En R3 encontramos dos errores:

1- Pasivas no declaradas.

2- Red 192.168.13.0/24 mal declarada

<img alt="Captura de Troubleshooting de Routing: EIGRP, OSPF y BGP: R1" width="546" height="298" loading="lazy" decoding="async" src="/images/Pasted image 20251027184825.png" style="width:100%; height:auto; display:block; margin:auto;">

**R3**

```bash
conf t
router eigrp TSHOOT
address-family ipv4 unicast autonomous-system 1
no network 192.168.13.0 0.0.0.0
network 192.168.13.3 0.0.0.0
af-interface l3
passive-inter
ex
af-interface l33
passive-inter
ex
ex
ex
```

## 3. iBGP en el AS 100

Se revisa primero el AS 100 y su conexión hacia el ISP.

<img alt="Captura de Troubleshooting de Routing: EIGRP, OSPF y BGP: 3. iBGP en el AS 100" width="1372" height="752" loading="lazy" decoding="async" src="/images/Pasted image 20251027185136.png" style="width:100%; height:auto; display:block; margin:auto;">

En R1 encontramos un error:

1- La red 192.168.13.3 le cambian el AS de BGP

<img alt="Captura de Troubleshooting de Routing: EIGRP, OSPF y BGP: 3. iBGP en el AS 100" width="461" height="184" loading="lazy" decoding="async" src="/images/Pasted image 20251027191358.png" style="width:100%; height:auto; display:block; margin:auto;">

**R1**

```bash
conf t
router bgp 100
no neighbor 192.168.13.3 remote-as 200
neighbor 192.168.13.3 remote-as 100
ex
```

En R3 encontramos un error:

1- La red 192.168.23.2  tiene cambiado el AS, tiene 200 y es 100

**R3**

```bash
conf t
router bgp 100
no neighbor 192.168.23.2 remote-as 200
neighbor 192.168.23.2 remote-as 100
ex
```

**Router ISP**

En el ISP se definen las sesiones eBGP hacia ambos sistemas autónomos de clientes.

**ISP**

```bash
en
conf t
router bgp 200
bgp router-id 7.7.7.7
neighbor 209.50.0.2 remote-as 100
neighbor 219.50.0.2 remote-as 300
ex
```

## 4. Ruta por defecto en el borde

Hacer: show run | sec rou

Ver que router ISP tiene la ruta por defecto

<img alt="Captura de Troubleshooting de Routing: EIGRP, OSPF y BGP: 4. Ruta por defecto en el borde" width="398" height="146" loading="lazy" decoding="async" src="/images/Pasted image 20251027193603.png" style="width:100%; height:auto; display:block; margin:auto;">

Pero R2 no tiene ruta

<img alt="Captura de Troubleshooting de Routing: EIGRP, OSPF y BGP: 4. Ruta por defecto en el borde" width="559" height="358" loading="lazy" decoding="async" src="/images/Pasted image 20251027193628.png" style="width:100%; height:auto; display:block; margin:auto;">

Por tanto agregaremos la ruta en R2

**R2**

```bash
en
conf t
ip route 0.0.0.0 0.0.0.0 Ethernet0/1 209.50.0.1
```

Volvemos a realizar el Paso 2 en la otra red

## 5. OSPF en la sede remota

En R5 la red 192.168.45.0/24 están mal declarada, el área que está puesta es 1, y debería ser 0.

**R5**

```bash
en
conf t
router ospf 1
no network 192.168.45.5 0.0.0.0 area 1
network 192.168.45.5 0.0.0.0 area 0
```

en R6 no están declaradas las interfaces pasivas

**R6**

```bash
en
conf t
router ospf 1
passive-inter l6
passive-inter l66
ex
```

## 6. BGP en la sede remota

en R4 no está declarada la ruta de eBGP

<img alt="Captura de Troubleshooting de Routing: EIGRP, OSPF y BGP: 6. BGP en la sede remota" width="424" height="165" loading="lazy" decoding="async" src="/images/Pasted image 20251027205052.png" style="width:100%; height:auto; display:block; margin:auto;">

**R4**

```bash
en
conf t
router bgp 300
neighbor 219.50.0.1 remote-as 200
ex
```

En R5 no tiene nada configurado de bgp

**R5**

```bash
en
conf t
router bgp 300
bgp router-id 5.5.5.5
neighbor 192.168.45.4 remote-as 300
neighbor 192.168.56.6 remote-as 300
ex
```

## 7. Resúmenes de EIGRP

**R2**

```bash
en
conf t
router eigrp TSHOOT
address-family ipv4 unicast autonomous-system 1
af-interface e0/0
summary-address 11.11.0.0 255.255.224.0
summary-address 33.33.32.0 255.255.252.0
exit-af-interface
af-interface e0/2
summary-address 11.11.0.0 255.255.224.0
summary-address 33.33.32.0 255.255.252.0
exit-af-interface
exit-address-family
exit
```

## 8. Área OSPF totalmente stub

El área 1 conserva sus rutas internas, pero recibe solo una ruta por defecto para destinos externos al área. R5 es el ABR y R6 el router interno.

<img alt="Captura de Troubleshooting de Routing: EIGRP, OSPF y BGP: 8. Área OSPF totalmente stub" width="885" height="494" loading="lazy" decoding="async" src="/images/Pasted image 20251027212259.png" style="width:100%; height:auto; display:block; margin:auto;">

Para esto tenemos que poner el área más aislado como stub

En el Router Borde de áreas debemos utilzar los siguientes comandos

**R5**

```bash
en
conf t
router ospf 1
area 1 stub no-summary
ex
```

y en el Router Aislado el siguient comando

**R6**

```bash
en
conf t
router ospf 1
area 1 stub
ex
```

## 9. Anuncio de loopbacks y next-hop BGP

Las loopbacks deben existir en la tabla local antes de anunciarlas. En R1 y R3 se anuncian los prefijos de prueba; R2 reescribe el next-hop de las rutas externas hacia sus vecinos iBGP.

**R1**

```bash
router bgp 100
network 11.11.11.1 mask 255.255.255.255
network 11.11.21.1 mask 255.255.255.255
neighbor 192.168.12.2 remote-as 100
ex
```

**R3**

```bash
router bgp 100
network 33.33.33.3 mask 255.255.255.255
network 33.33.34.3 mask 255.255.255.255
neighbor 192.168.13.1 remote-as 100
ex
```

**R2**

```bash
router bgp 100
neighbor 192.168.12.1 remote-as 100
neighbor 192.168.23.3 remote-as 100
neighbor 209.50.0.1 remote-as 200
neighbor 192.168.12.1 next-hop-self
neighbor 192.168.23.3 next-hop-self
ex
```

**R4**

```bash
router bgp 300
neighbor 192.168.45.5 remote-as 300
neighbor 192.168.45.5 next-hop-self
ex
```

**R6**

```bash
router bgp 300
bgp router-id 6.6.6.6
neighbor 192.168.56.5 remote-as 300
network 192.168.60.6 mask 255.255.255.255
ex
```

La sede OSPF utiliza R5 como reflector para no depender de un camino iBGP R4–R6 a través de un área totalmente stub.

**R5**

```bash
router bgp 300
neighbor 192.168.45.4 route-reflector-client
neighbor 192.168.56.6 route-reflector-client
ex
```

## 10. Ocultar la loopback 66 fuera del área

R5 puede suprimir el anuncio interárea de una ruta específica con `area range not-advertise`, sin distribute-list, prefix-list ni route-map.

**R5**

```bash
router ospf 1
area 1 range 192.168.66.6 255.255.255.255 not-advertise
ex
```

## 11. Exportación del IGP mediante route-maps

Los routers de borde exportan únicamente prefijos propios. No se redistribuye BGP de vuelta al IGP de forma indiscriminada: las sedes utilizan una ruta por defecto para salir.

**R2**

```bash
ip prefix-list SEDE-EIGRP permit 11.11.0.0/19
ip prefix-list SEDE-EIGRP permit 33.33.32.0/22
ip prefix-list SEDE-EIGRP permit 192.168.12.0/24
ip prefix-list SEDE-EIGRP permit 192.168.13.0/24
ip prefix-list SEDE-EIGRP permit 192.168.23.0/24
route-map EXPORTAR-EIGRP permit 10
match ip address prefix-list SEDE-EIGRP
ex
router bgp 100
redistribute eigrp 1 route-map EXPORTAR-EIGRP
ex
router eigrp TSHOOT
address-family ipv4 unicast autonomous-system 1
af-topology base
redistribute static metric 10000 100 255 1 1500
variance 2
exit-af-topology
exit-address-family
exit
```

**R4**

```bash
ip prefix-list SEDE-OSPF permit 192.168.45.0/24
ip prefix-list SEDE-OSPF permit 192.168.56.0/24
ip prefix-list SEDE-OSPF permit 192.168.60.6/32
route-map EXPORTAR-OSPF permit 10
match ip address prefix-list SEDE-OSPF
ex
router bgp 300
redistribute ospf 1 route-map EXPORTAR-OSPF
ex
ip route 0.0.0.0 0.0.0.0 219.50.0.1
router ospf 1
default-information originate
ex
```

`variance 2` solo incorpora alternativas que cumplan la condición de factibilidad de EIGRP. Comprueba la distancia reportada antes de esperar balanceo por caminos de distinta métrica.

## Verificación

### Interfaces y planos de control

```bash
show ip interface brief
show ip protocols
show eigrp address-family ipv4 neighbors
show ip ospf neighbor
show ip bgp summary
show ip route
show route-map
```

### Objetivos de los tickets

- Las interfaces de tránsito están activas y usan las direcciones de la topología.
- R1/R2/R3 forman vecindad EIGRP y sesiones iBGP.
- R4/R5/R6 forman las sesiones iBGP del AS 300.
- R6 no instala prefijos interárea en el área totalmente stub: recibe una ruta por defecto, además de las rutas propias del área.
- R2 recibe los resúmenes de las loopbacks por el enlace adecuado.
- R4 no recibe la loopback 66 de R6.
- Las redes propias se exportan mediante los route-maps previstos.

```bash
show ip route 0.0.0.0
show ip route 192.168.66.6
show ip eigrp topology
show ip bgp
```

Prueba pings con origen en las loopbacks y traceroute entre sedes. Si una vecindad funciona pero un prefijo falta, revisa su selección y redistribución antes de reiniciar procesos.

# Conclusión

El método evita confundir un fallo de interfaz con uno de routing o de política. La secuencia interfaces → IGP → BGP → redistribución permite acotar cada ticket y verificar el efecto de cada cambio antes de pasar al siguiente.
