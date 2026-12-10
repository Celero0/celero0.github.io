+++
draft = false
title = "Caso de Estudio 3: Alta Disponibilidad y Seguridad Corporativa"
date = 2026-11-19T12:00:00Z
description = "Campus redundante con MSTP, HSRPv2, IP SLA, DHCP Snooping, filtrado, MP-BGP multihoming y VPN site-to-site."
weight = 12
tags = []
categories = []
slug = ""
authors = []
externalLink = ""
series = []
+++
---
- Tags: #CCNP #MSTP #HSRP #IPSLA #PACL #VACL #BGP #IPSec

---

# Introducción

Este escenario construye una **red corporativa redundante** con cuatro switches, dos gateways y salida por dos proveedores. La preferencia del gateway se reparte entre IPv4 e IPv6, mientras IP SLA y tracking permiten cambiar de equipo ante una falla.

Se practican EtherChannel, MSTP, HSRPv2, DHCP Snooping, filtrado entre equipos, redistribución OSPF/EIGRP y multihoming BGP. Una VPN site-to-site protege el tráfico entre las redes `172.16.10.0/24` y `172.16.20.0/24`.

- **ALS1/ALS2**: acceso; **DLS1/DLS2**: distribución.
- **R1/R2**: gateways con router-on-a-stick y HSRP.
- **R3**: servidor DHCP y frontera EIGRP/OSPF.
- **R4 (AS 64600)**: borde con dos proveedores.
- **ISP-1 (AS 100)**: loopback `8.8.8.8`; **ISP-2 (AS 200)**: loopback `4.4.4.4`.
- **BR (AS 65000)**: sucursal externa con LAN `205.0.0.0/30`.

Las VLAN 10, 20, 30 y 40 utilizan `192.168.<VLAN>.0/24` y `3001:ABCD:ABCD:<VLAN>::/64`. La VLAN 90 es nativa.

El escenario parte con los enlaces de tránsito y las loopbacks de los proveedores direccionados según la topología. Los bloques del desarrollo se aplican en modo de configuración global, salvo los comandos de verificación.

# Topología

<img alt="Captura de Caso de Estudio 3: Alta Disponibilidad y Seguridad Corporativa: Topología" width="1917" height="700" decoding="async" src="/images/Pasted image 20250622230005.png" style="width:100%; height:auto; display:block; margin:auto;">

# Requerimientos

## A. Configuración de Switching Básico

- Implementar microsegmentación de dominio de broadcast, según ID propuesto y nombre de referencia.
- Permitir el paso de VLANs creadas por interfaces correspondientes.
- Debe permitir el paso de VLAN Nativa, con configuración apropiada para este fin.
- Desactivar DTP en todas las interfaces de los SW.
- Las interfaces que no estén en uso deberán quedar desactivadas.
- Asignar las interfaces correspondientes a las VLANs de Datos.
- Implementar algún tipo de seguridad que permita ignorar los nuevos frames que lleguen a las interfaces de acceso de los SW en caso de que exceda la cantidad máxima de MAC por defecto que tiene los SW.
- Implementar solución de agregado de enlace L2 en base protocolo propuesto. Es importante considerar que los Port-Channel que están en los DLS son los que deben negociar y de los ALS escuchar, según corresponda.

## B. Configuración de Switching Intermedio

- Implementar MSTP en todos los switches.
- Deberá crear la región 1, y con el nombre ENCOR. La instancia 2, deberá mapear a la VLAN10 y VLAN20. La instancia 4, deberá mapear a la VLAN30 y VLAN40.
- Realizar las modificaciones necesarias para que VLAN30 y VLAN40 sea root primary en DLS2 y root secondary en DLS1.
- Realizar las modificaciones necesarias para que VLAN10 y VLAN20 sea root primary en DLS1 y root secondary en DLS2.
- Reducir a la mitad los temporizadores de MSTP. En caso de ser decimal, aproximar al entero siguiente.
- Permitir autorecuperación de interfaces de 30 segundos. Realizar implementación para lograr este objetivo.
- Implementar DHCP Snooping donde permita asegurar el servicio DHCP en la red corporativa.
- Limitar a 3 mensajes DHCP por segundo en los puertos de acceso y pasar a err-disable si se supera el límite.
- Interfaces que conectan a equipos finales deberán tener mecanismo que permita pasar automáticamente al estado de FWD, además de no enviar ni recibir BPDU.
- PC de VLAN10 y VLAN20 no pueden comunicarse a nivel de capa 2 ni capa 3, implemente solución adecuada para aquello.
- PC de VLAN30 y VLAN40 no pueden comunicarse a nivel de capa 2 ni capa 3, implemente solución adecuada para aquello.

## C. Configuración de Alta Disponibilidad

- Realizar enrutamiento intervlan en los equipos apropiados, según direccionamiento propuesto.
- Implementar protocolo de alta disponibilidad propietario Cisco en versión 2. Utilizar como VIPv4 IP10 y para IPv6 VIPv6 ::10.
- Realizar las configuraciones pertinentes, para que todo el tráfico IPv4 prefiera R2 y el tráfico IPv6 prefiera R1.
- Modificar los temporizadores los cuales deben quedar a 200 mseg el hello y 800 mseg en hold-time para IPv4. Para IPv6 los temporizadores deben queden equivalentes a protocolos VRRPv3.
- Implementar IP SLA, para que, en caso de falla de loopback del ISP-2, todo el tráfico automáticamente prefiera router R1.
- Implementar track para que enlace ascendente de R1 en caso de falla, todo el tráfico IPv6 prefiera el router R2.

## D. Configuración de Enrutamiento

- Implementar protocolos de enrutamiento IGP propuestos en IPv4/IPv6.
- R1 y R2 debe mandar las rutas sumarizadas de redes LAN a nivel de IPv4/IPv6.
- Utilizar a router R3 para asignar IPv4 de manera automática en equipos finales. Debe excluir las primeras 7 IP. Debe proporcionar como DNS principal la IP 4.4.4.4 y DNS Secundario la 8.8.8.8.
- La redistribución de protocolos IGP a nivel IPv4 será mediante route-maps. Todas las rutas externas que sean inyectadas a protocolo estado de enlace deberá añadir un costo base de 35 y ser variable. Para el caso de protocolo vector distancia, debe asegurarse que la métrica sea asociada a los valores K de la interfaz.
- La redistribución de protocolos IGP a nivel IPv6 será de manera directa.
- Implementar MP-BGP para IPv4/IPv6. Debe generar las sesiones pares respectivas, según AS solicitados. La loopback de ambos ISP y red de sucursal BR deben participar como prefijos en protocolo de enrutamiento.
- Realizar redistribuciones entre IGP y EGP a nivel IPv4 mediante route-map. Para IPv6 la redistribución será de manera directa.
- Generar manipulación de atributos mediante mapas de rutas, donde el ISP-1 a nivel IPv6 le informe a sus routers vecinos que su prefijo tendrá un valor de 500 a nivel de métrica. Debe manipular el atributo adecuado para esto.
- Generar manipulación de atributos mediante mapas de rutas, donde el tráfico a nivel IPv6 prefiera el ISP-1 y para IPv4 el ISP-2. Debe manipular el atributo adecuado para esto.
- Implementar solución para que los AS 64600 y AS 65000 no sean considerados como sistemas autónomos de tránsito por parte de los ISP.
- Implementar solución de VPN Site-to-Site, donde el tráfico entre la red 172.16.10.0/24 y 172.16.20.0/24 viaje de forma protegida, utilizando los siguientes parámetros:

<img alt="Captura de Caso de Estudio 3: Alta Disponibilidad y Seguridad Corporativa: D. Configuración de Enrutamiento" width="807" height="768" loading="lazy" decoding="async" src="/images/Pasted image 20250622230502.png" style="width:100%; height:auto;">

# Desarrollo

## 1. Creación de VLANs

Requerimientos:
- Implementar microsegmentación de dominio de broadcast, según ID propuesto y nombre de referencia.
- Permitir el paso de VLANs creadas por interfaces correspondientes.

**ALS1**

```bash
en
conf t
vlan 10,20,30,40,90
ex
vtp mode transparent
```

**ALS2**

```bash
en
conf t
vlan 10,20,30,40,90
ex
vtp mode transparent
```

**DLS1**

```bash
en
conf t
vlan 10,20,30,40,90
ex
vtp mode transparent
```

**DLS2**

```bash
en
conf t
vlan 10,20,30,40,90
ex
vtp mode transparent
```

## 2. Configuración enlaces de acceso

Requerimientos:
- Asignar las interfaces correspondientes a las VLANs de Datos.
- Implementar algún tipo de seguridad que permita ignorar los nuevos frames que lleguen a las interfaces de acceso de los SW en caso de que exceda la cantidad máxima de MAC por defecto que tiene los SW.
- Interfaces que conectan a equipos finales deberán tener mecanismo que permita pasar automáticamente al estado de FWD, además de no enviar ni recibir BPDU.

**ALS1**

```bash
int e0/2
sw mo acc
sw acc vlan 10
sw port-security
switchport port-security mac-address sticky
switchport port-security maximum 1
switchport port-security violation protect
spanning-tree bpduguard enable
spanning-tree bpdufilter enable
spanning-tree portfast
no shut
ex
int e0/3
sw mo acc
sw acc vlan 20
sw port-security
switchport port-security mac-address sticky
switchport port-security maximum 1
switchport port-security violation protect
spanning-tree bpduguard enable
spanning-tree bpdufilter enable
spanning-tree portfast
no shut
ex
```

**ALS2**

```bash
int e0/2
sw mo acc
sw acc vlan 30
sw port-security
switchport port-security mac-address sticky
switchport port-security maximum 1
switchport port-security violation protect
spanning-tree bpduguard enable
spanning-tree bpdufilter enable
spanning-tree portfast
no shut
ex
int e0/3
sw mo acc
sw acc vlan 40
sw port-security
switchport port-security mac-address sticky
switchport port-security maximum 1
switchport port-security violation protect
spanning-tree bpduguard enable
spanning-tree bpdufilter enable
spanning-tree portfast
no shut
ex
```

## 3. Configuración de enlaces troncales

**ALS1**

```bash
int ran e1/0-3, e0/0-1
sw mo tr
sw tr encapsulation dot1q
sw tr all vlan 10,20,30,40,90
sw tr native vlan 90
sw nonegotiate
no shut
ex
```

**ALS2**

```bash
int ran e1/0-3, e0/0-1
sw mo tr
sw tr encapsulation dot1q
sw tr all vlan 10,20,30,40,90
sw tr native vlan 90
sw nonegotiate
no shut
ex
```

**DLS1**

```bash
int ran e1/0-3, e0/0-1, e0/3
sw mo tr
sw tr encapsulation dot1q
sw tr all vlan 10,20,30,40,90
sw tr native vlan 90
sw nonegotiate
no shut
ex
```

**DLS2**

```bash
int ran e1/0-3, e0/0-1, e0/3
sw mo tr
sw tr encapsulation dot1q
sw tr all vlan 10,20,30,40,90
sw tr native vlan 90
sw nonegotiate
no shut
ex
```

## 4. Configuración de etherchannel

Requerimientos:
- Implementar solución de agregado de enlace L2 en base protocolo propuesto. Es importante considerar que los Port-Channel que están en los DLS son los que deben negociar y de los ALS escuchar, según corresponda.

**DLS1**

```bash
int ran e1/0-1
channel-group 3 mode active
ex
int ran e0/0-1
channel-group 6 mode on
ex
int ran e1/2-3
channel-group 2 mode desirable
ex
```

**DLS2**

```bash
int ran e1/0-1
channel-group 4 mode desirable
ex
int ran e0/0-1
channel-group 6 mode on
ex
int ran e1/2-3
channel-group 5 mode active
ex
```

**ALS1**

```bash
int ran e1/0-1
channel-group 4 mode auto
ex
int ran e0/0-1
channel-group 1 mode on
ex
int ran e1/2-3
channel-group 2 mode auto
ex
```

**ALS2**

```bash
int ran e1/0-1
channel-group 3 mode passive
ex
int ran e0/0-1
channel-group 1 mode on
ex
int ran e1/2-3
channel-group 5 mode passive
ex
```

## 5. Configuración MSTP

Requerimientos:
- Implementar MSTP en todos los switches.
- Deberá crear la región 1, y con el nombre ENCOR. La instancia 2, deberá mapear a la VLAN10 y VLAN 20. La instancia 4, deberá mapear a la VLAN30 y VLAN40.
- Reducir a la mitad los temporizadores de MSTP. En caso de ser decimal, aproximar al entero siguiente.

Se utiliza hello de 1 segundo, forward delay de 8 segundos y max age de 10 segundos.

**ALS1**

```bash
spanning-tree mode mst
spanning-tree mst configuration
name ENCOR
revision 1
instance 2 vlan 10, 20
instance 4 vlan 30, 40
ex
spanning-tree mst hello-time 1
spanning-tree mst forward-time 8
spanning-tree mst max-age 10
```

**ALS2**

```bash
spanning-tree mode mst
spanning-tree mst configuration
name ENCOR
revision 1
instance 2 vlan 10, 20
instance 4 vlan 30, 40
ex
spanning-tree mst hello-time 1
spanning-tree mst forward-time 8
spanning-tree mst max-age 10
```

**DLS1**

```bash
spanning-tree mode mst
spanning-tree mst configuration
name ENCOR
revision 1
instance 2 vlan 10, 20
instance 4 vlan 30, 40
ex
spanning-tree mst hello-time 1
spanning-tree mst forward-time 8
spanning-tree mst max-age 10
```

**DLS2**

```bash
spanning-tree mode mst
spanning-tree mst configuration
name ENCOR
revision 1
instance 2 vlan 10, 20
instance 4 vlan 30, 40
ex
spanning-tree mst hello-time 1
spanning-tree mst forward-time 8
spanning-tree mst max-age 10
```

## 6. Configuración STP Root Device

- Realizar las modificaciones necesarias para que VLAN30 y VLAN40 sea root primary en DLS2 y root secondary en DLS1.
- Realizar las modificaciones necesarias para que VLAN10 y VLAN20 sea root primary en DLS1 y root secondary en DLS2.

**DLS1**

```bash
spanning-tree mst 2 root primary
spanning-tree mst 4 root secondary
```

**DLS2**

```bash
spanning-tree mst 2 root secondary
spanning-tree mst 4 root primary
```

## 7. Configuración Router On Stick

- Realizar enrutamiento intervlan en los equipos apropiados, según direccionamiento propuesto.

**R1**

```bash
en
conf t
ipv6 unicast-routing
int e0/3
no shut
ex
int e0/3.10
enc dot1q 10
ip add 192.168.10.1 255.255.255.0
ipv6 add 3001:ABCD:ABCD:10::1/64
ex
int e0/3.20
enc dot1q 20
ip add 192.168.20.1 255.255.255.0
ipv6 add 3001:ABCD:ABCD:20::1/64
ex
int e0/3.30
enc dot1q 30
ip add 192.168.30.1 255.255.255.0
ipv6 add 3001:ABCD:ABCD:30::1/64
ex
int e0/3.40
enc dot1q 40
ip add 192.168.40.1 255.255.255.0
ipv6 add 3001:ABCD:ABCD:40::1/64
ex
```

**R2**

```bash
en
conf t
ipv6 unicast-routing
int e0/3
no shut
ex
int e0/3.10
enc dot1q 10
ip add 192.168.10.2 255.255.255.0
ipv6 add 3001:ABCD:ABCD:10::2/64
ex
int e0/3.20
enc dot1q 20
ip add 192.168.20.2 255.255.255.0
ipv6 add 3001:ABCD:ABCD:20::2/64
ex
int e0/3.30
enc dot1q 30
ip add 192.168.30.2 255.255.255.0
ipv6 add 3001:ABCD:ABCD:30::2/64
ex
int e0/3.40
enc dot1q 40
ip add 192.168.40.2 255.255.255.0
ipv6 add 3001:ABCD:ABCD:40::2/64
ex
```

## 8. Configuración HSRP

Requerimientos:
- Implementar protocolo de alta disponibilidad propietario Cisco en versión 2. Utilizar como VIPv4 IP10 y para IPv6 VIPv6 ::10.
- Realizar las configuraciones pertinentes, para que todo el tráfico IPv4 prefiera R2 y el tráfico IPv6 prefiera R1.
- Modificar los temporizadores los cuales deben quedar a 200 mseg el hello y 800 mseg en hold-time para IPv4. Para IPv6 los temporizadores deben queden equivalentes a protocolos VRRPv3.

**R1**

```bash
int e0/3.10
standby version 2
standby 10 ip 192.168.10.10
standby 10 priority 90
standby 10 preempt
standby 10 timers msec 200 msec 800
standby 100 ipv6 3001:ABCD:ABCD:10::10/64
standby 100 priority 120
standby 100 preempt
standby 100 timers 1 3
ex
int e0/3.20
standby version 2
standby 20 ip 192.168.20.10
standby 20 priority 90
standby 20 preempt
standby 20 timers msec 200 msec 800
standby 200 ipv6 3001:ABCD:ABCD:20::10/64
standby 200 priority 120
standby 200 preempt
standby 200 timers 1 3
ex
int e0/3.30
standby version 2
standby 30 ip 192.168.30.10
standby 30 priority 90
standby 30 preempt
standby 30 timers msec 200 msec 800
standby 300 ipv6 3001:ABCD:ABCD:30::10/64
standby 300 priority 120
standby 300 preempt
standby 300 timers 1 3
ex
int e0/3.40
standby version 2
standby 40 ip 192.168.40.10
standby 40 priority 90
standby 40 preempt
standby 40 timers msec 200 msec 800
standby 400 ipv6 3001:ABCD:ABCD:40::10/64
standby 400 priority 120
standby 400 preempt
standby 400 timers 1 3
ex
```

**R2**

```bash
int e0/3.10
standby version 2
standby 10 ip 192.168.10.10
standby 10 priority 120
standby 10 preempt
standby 10 timers msec 200 msec 800
standby 100 ipv6 3001:ABCD:ABCD:10::10/64
standby 100 priority 90
standby 100 preempt
standby 100 timers 1 3
ex
int e0/3.20
standby version 2
standby 20 ip 192.168.20.10
standby 20 priority 120
standby 20 preempt
standby 20 timers msec 200 msec 800
standby 200 ipv6 3001:ABCD:ABCD:20::10/64
standby 200 priority 90
standby 200 preempt
standby 200 timers 1 3
ex
int e0/3.30
standby version 2
standby 30 ip 192.168.30.10
standby 30 priority 120
standby 30 preempt
standby 30 timers msec 200 msec 800
standby 300 ipv6 3001:ABCD:ABCD:30::10/64
standby 300 priority 90
standby 300 preempt
standby 300 timers 1 3
ex
int e0/3.40
standby version 2
standby 40 ip 192.168.40.10
standby 40 priority 120
standby 40 preempt
standby 40 timers msec 200 msec 800
standby 400 ipv6 3001:ABCD:ABCD:40::10/64
standby 400 priority 90
standby 400 preempt
standby 400 timers 1 3
ex
```

## 9. Configurar SLA para respaldo HSRP

Requerimientos:
- Implementar IP SLA, para que, en caso de falla de loopback del ISP-2, todo el tráfico automáticamente prefiera router R1.

**R2**

```bash
ip sla 1
icmp-echo 4.4.4.4
frequency 5
exit
ip sla schedule 1 start-time now life forever
track 1 ip sla 1 reachability
delay down 5 up 3
ex
```

**R2**

```bash
int e0/3.10
standby 10 track 1 decrement 40
ex
int e0/3.20
standby 20 track 1 decrement 40
ex
int e0/3.30
standby 30 track 1 decrement 40
ex
int e0/3.40
standby 40 track 1 decrement 40
ex
```

- Implementar track para que enlace ascendente de R1 en caso de falla, todo el tráfico IPv6 prefiera el router R2.

**R1**

```bash
track 1 interface Ethernet0/0 line-protocol
delay down 5 up 3
ex
```

**R1**

```bash
int e0/3.10
standby 100 track 1 decrement 40
ex
int e0/3.20
standby 200 track 1 decrement 40
ex
int e0/3.30
standby 300 track 1 decrement 40
ex
int e0/3.40
standby 400 track 1 decrement 40
ex
```

## 10. Configuración EIGRP

Requerimientos:

**R1**

```bash
router eigrp 123
eigrp router-id 1.1.1.1
network 192.168.13.0 0.0.0.255
network 192.168.10.0 0.0.0.255
network 192.168.20.0 0.0.0.255
network 192.168.30.0 0.0.0.255
network 192.168.40.0 0.0.0.255
passive-interface e0/3.10
passive-interface e0/3.20
passive-interface e0/3.30
passive-interface e0/3.40
ex
ipv6 router eigrp 123
eigrp router-id 1.1.1.1
passive-interface e0/3.10
passive-interface e0/3.20
passive-interface e0/3.30
passive-interface e0/3.40
ex
int e0/0
ipv6 eigrp 123
ex
int e0/3.10
ipv6 eigrp 123
ex
int e0/3.20
ipv6 eigrp 123
ex
int e0/3.30
ipv6 eigrp 123
ex
int e0/3.40
ipv6 eigrp 123
ex
```

**R2**

```bash
router eigrp 123
eigrp router-id 2.2.2.2
network 192.168.23.0 0.0.0.255
network 192.168.10.0 0.0.0.255
network 192.168.20.0 0.0.0.255
network 192.168.30.0 0.0.0.255
network 192.168.40.0 0.0.0.255
passive-interface e0/3.10
passive-interface e0/3.20
passive-interface e0/3.30
passive-interface e0/3.40
ex
ipv6 router eigrp 123
eigrp router-id 2.2.2.2
passive-interface e0/3.10
passive-interface e0/3.20
passive-interface e0/3.30
passive-interface e0/3.40
ex
int e0/1
ipv6 eigrp 123
ex
int e0/3.10
ipv6 eigrp 123
ex
int e0/3.20
ipv6 eigrp 123
ex
int e0/3.30
ipv6 eigrp 123
ex
int e0/3.40
ipv6 eigrp 123
ex
```

**R3**

```bash
en
conf t
ipv6 unicast-routing
router eigrp 123
eigrp router-id 3.3.3.3
network 192.168.13.0 0.0.0.255
network 192.168.23.0 0.0.0.255
ex
ipv6 router eigrp 123
eigrp router-id 3.3.3.3
ex
int e0/0
ipv6 eigrp 123
ex
int e0/1
ipv6 eigrp 123
ex
```

## 11. Configuración OSPF

**R3**

```bash
router ospf 1
router-id 3.3.3.3
network 192.168.34.0 0.0.0.255 area 0
ex
ipv6 router ospf 1
router-id 3.3.3.3
ex
int e0/2
ipv6 ospf 1 area 0
ex
```

**R4**

```bash
en
conf t
ipv6 unicast-routing
router ospf 1
router-id 4.4.4.4
network 192.168.34.0 0.0.0.255 area 0
ex
ipv6 router ospf 1
router-id 4.4.4.4
ex
int e0/2
ipv6 ospf 1 area 0
ex
```

## 12. Configuración BGP

**R4**

```bash
router bgp 64600
bgp router-id 4.4.4.4
neighbor 200.0.0.2 remote-as 100
neighbor 201.0.0.2 remote-as 200
neighbor 3001:ABCD:ABCD:200::2 remote-as 100
neighbor 3001:ABCD:ABCD:201::2 remote-as 200
address-family ipv4
neighbor 200.0.0.2 activate
neighbor 201.0.0.2 activate
network 192.168.34.0 mask 255.255.255.0
exit-address-family
address-family ipv6
neighbor 3001:ABCD:ABCD:200::2 activate
neighbor 3001:ABCD:ABCD:201::2 activate
network 3001:ABCD:ABCD:34::0/64
exit-address-family
exit
```

**ISP-1**

```bash
en
conf t
ipv6 unicast-routing
router bgp 100
bgp router-id 5.5.5.5
neighbor 200.0.0.1 remote-as 64600
neighbor 202.0.0.1 remote-as 65000
neighbor 3001:ABCD:ABCD:200::1 remote-as 64600
neighbor 3001:ABCD:ABCD:202::1 remote-as 65000
address-family ipv4
neighbor 200.0.0.1 activate
neighbor 202.0.0.1 activate
network 8.8.8.8 mask 255.255.255.255
exit-address-family
address-family ipv6
neighbor 3001:ABCD:ABCD:200::1 activate
neighbor 3001:ABCD:ABCD:202::1 activate
network 3001:ABCD:ABCD:8::8/128
exit-address-family
exit
```

**ISP-2**

```bash
en
conf t
ipv6 unicast-routing
router bgp 200
bgp router-id 6.6.6.6
neighbor 201.0.0.1 remote-as 64600
neighbor 203.0.0.1 remote-as 65000
neighbor 3001:ABCD:ABCD:201::1 remote-as 64600
neighbor 3001:ABCD:ABCD:203::1 remote-as 65000
address-family ipv4
neighbor 201.0.0.1 activate
neighbor 203.0.0.1 activate
network 4.4.4.4 mask 255.255.255.255
exit-address-family
address-family ipv6
neighbor 3001:ABCD:ABCD:201::1 activate
neighbor 3001:ABCD:ABCD:203::1 activate
network 3001:ABCD:ABCD:4::4/128
exit-address-family
exit
```

**BR**

```bash
en
conf t
ipv6 unicast-routing
router bgp 65000
bgp router-id 7.7.7.7
neighbor 202.0.0.2 remote-as 100
neighbor 203.0.0.2 remote-as 200
neighbor 3001:ABCD:ABCD:202::2 remote-as 100
neighbor 3001:ABCD:ABCD:203::2 remote-as 200
address-family ipv4
neighbor 202.0.0.2 activate
neighbor 203.0.0.2 activate
network 205.0.0.0 mask 255.255.255.252
exit-address-family
address-family ipv6
neighbor 3001:ABCD:ABCD:202::2 activate
neighbor 3001:ABCD:ABCD:203::2 activate
network 3001:ABCD:ABCD:205::/112
exit-address-family
exit
```

## 13. Sumarización de redes en ipv4 e ipv6 EIGRP

Requerimientos:
- R1 y R2 debe mandar las rutas sumarizadas de redes LAN a nivel de IPv4/IPv6.

**R1**

```bash
int e0/0
ip summary-address eigrp 123 192.168.0.0 255.255.192.0
ipv6 summary-address eigrp 123 3001:ABCD:ABCD:0::/57
ex
```

## 14. Redistribución Route-Map OSPF-EIGRP IPV4

Requerimientos:
- La redistribución de protocolos IGP a nivel IPv4 será mediante route-maps. Todas las rutas externas que sean inyectadas a protocolo estado de enlace deberá añadir un costo base de 35 y ser variable. Para el caso de protocolo vector distancia, debe asegurarse que la métrica sea asociada a los valores K de la interfaz.

#### EIGRP A OSPF

**R3**

```bash
ip prefix-list RUTAS-EIGRP permit 192.168.0.0/18
ip prefix-list RUTAS-EIGRP permit 192.168.13.0/24
ip prefix-list RUTAS-EIGRP permit 192.168.23.0/24
route-map OSPF permit
match ip address prefix-list RUTAS-EIGRP
set metric 35
set metric-type type-1
ex
router ospf 1
redistribute eigrp 123 route-map OSPF subnets
ex
```

#### OSPF A EIGRP

**R3**

```bash
ip prefix-list RUTAS-OSPF permit 192.168.34.0/24
route-map EIGRP permit
match ip address prefix-list RUTAS-OSPF
set metric 10000 100 255 1 1500
ex
router eigrp 123
redistribute ospf 1 route-map EIGRP
ex
```

## 15. Redistribución Route-Map OSPF-BGP IPV4

#### BGP A OSPF

**R4**

```bash
ip prefix-list RUTAS-BGP permit 192.168.34.0/24
ip prefix-list RUTAS-BGP permit 200.0.0.0/30
ip prefix-list RUTAS-BGP permit 201.0.0.0/30
ip prefix-list RUTAS-BGP permit 8.8.8.8/32
ip prefix-list RUTAS-BGP permit 4.4.4.4/32
ip prefix-list RUTAS-BGP permit 202.0.0.0/30
ip prefix-list RUTAS-BGP permit 203.0.0.0/30
ip prefix-list RUTAS-BGP permit 205.0.0.0/30
route-map OSPF-BGP permit
match ip address prefix-list RUTAS-BGP
set metric 100
ex
router ospf 1
redistribute bgp 64600 route-map OSPF-BGP subnets
ex
```

**R4**

```bash
ip prefix-list RUTAS-OSPF permit 192.168.0.0/18
ip prefix-list RUTAS-OSPF permit 192.168.34.0/24
route-map BGP permit
match ip address prefix-list RUTAS-OSPF
set metric 200
ex
router bgp 64600
redistribute ospf 1 route-map BGP
ex
```

## 16. Configuración VPN

Requerimientos:
- Implementar solución de VPN Site-to-Site, donde el tráfico entre la red 172.16.10.0/24 y 172.16.20.0/24 viaje de forma protegida, utilizando los siguientes parámetros:

<img alt="Captura de Caso de Estudio 3: Alta Disponibilidad y Seguridad Corporativa: 16. Configuración VPN" width="850" height="788" loading="lazy" decoding="async" src="/images/Pasted image 20250623221153.png" style="width:100%; height:auto; display:block; margin:auto;">

#### ISAKMP

**R1**

```bash
crypto isakmp policy 1
authentication pre-share
encryption aes 256
hash sha
group 5
lifetime 86400
ex
crypto isakmp key ccnpv8 address 192.168.23.2
```

**R2**

```bash
crypto isakmp policy 1
authentication pre-share
encryption aes 256
hash sha
group 5
lifetime 86400
ex
crypto isakmp key ccnpv8 address 192.168.13.1
```

#### IPSEC

**R1**

```bash
crypto ipsec transform-set CASO-3 esp-aes esp-sha-hmac
ex
ip access-list extended VPN
permit ip 172.16.10.0 0.0.0.255 172.16.20.0 0.0.0.255
ex
crypto map MAPA-PRUEBA3 1 ipsec-isakmp
match address VPN
set peer 192.168.23.2
set transform-set CASO-3
ex
int e0/0
crypto map MAPA-PRUEBA3
ex
```

**R2**

```bash
crypto ipsec transform-set CASO-3 esp-aes esp-sha-hmac
ex
ip access-list extended VPN
permit ip 172.16.20.0 0.0.0.255 172.16.10.0 0.0.0.255
ex
crypto map MAPA-PRUEBA3 1 ipsec-isakmp
match address VPN
set peer 192.168.13.1
set transform-set CASO-3
ex
int e0/1
crypto map MAPA-PRUEBA3
ex
```

## 17. DHCP y relay

R3 entrega direcciones para las cuatro VLAN. Se excluyen las primeras siete IP y la VIP `.10` de HSRP. En R1 y R2, el helper apunta al enlace propio hacia R3.

**R3**

```bash
ip dhcp excluded-address 192.168.10.1 192.168.10.7
ip dhcp excluded-address 192.168.10.10
ip dhcp pool VLAN10
network 192.168.10.0 255.255.255.0
default-router 192.168.10.10
dns-server 4.4.4.4 8.8.8.8
ex
ip dhcp excluded-address 192.168.20.1 192.168.20.7
ip dhcp excluded-address 192.168.20.10
ip dhcp pool VLAN20
network 192.168.20.0 255.255.255.0
default-router 192.168.20.10
dns-server 4.4.4.4 8.8.8.8
ex
ip dhcp excluded-address 192.168.30.1 192.168.30.7
ip dhcp excluded-address 192.168.30.10
ip dhcp pool VLAN30
network 192.168.30.0 255.255.255.0
default-router 192.168.30.10
dns-server 4.4.4.4 8.8.8.8
ex
ip dhcp excluded-address 192.168.40.1 192.168.40.7
ip dhcp excluded-address 192.168.40.10
ip dhcp pool VLAN40
network 192.168.40.0 255.255.255.0
default-router 192.168.40.10
dns-server 4.4.4.4 8.8.8.8
ex
```

**R1**

```bash
int e0/3.10
ip helper-address 192.168.13.3
ex
int e0/3.20
ip helper-address 192.168.13.3
ex
int e0/3.30
ip helper-address 192.168.13.3
ex
int e0/3.40
ip helper-address 192.168.13.3
ex
```

**R2**

```bash
int e0/3.10
ip helper-address 192.168.23.3
ex
int e0/3.20
ip helper-address 192.168.23.3
ex
int e0/3.30
ip helper-address 192.168.23.3
ex
int e0/3.40
ip helper-address 192.168.23.3
ex
```

## 18. DHCP Snooping y recuperación de puertos

Habilita Snooping en todos los switches para VLAN 10/20/30/40. Limita los puertos de acceso a 3 mensajes DHCP por segundo; `limit rate` no mide préstamos ni solicitudes por minuto.

En ALS1 y ALS2, los port-channels hacia DLS transportan las respuestas del servidor. En DLS1 y DLS2, el enlace `e0/3` conecta con los gateways.

**Todos los switches**

```bash
ip dhcp snooping
ip dhcp snooping vlan 10,20,30,40
errdisable recovery cause dhcp-rate-limit
errdisable recovery cause bpduguard
errdisable recovery interval 30
```

**ALS1 y ALS2**

```bash
int ran e0/2-3
ip dhcp snooping limit rate 3
ex
int ran e1/0-3
ip dhcp snooping trust
ex
```

**DLS1 y DLS2**

```bash
int e0/3
ip dhcp snooping trust
ex
```

## 19. Aislamiento de equipos

Las ACL IPv4 e IPv6 de acceso bloquean ambos sentidos de cada pareja. Una MAC ACL puede bloquear tráfico no IP; no sustituye las ACL IP en plataformas que procesan esos protocolos por separado.

**ALS1 — VLAN 10 y 20**

```bash
ip access-list extended AISLAR-10-20
deny ip 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255
deny ip 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255
permit ip any any
ex
ipv6 access-list AISLAR-10-20-V6
deny ipv6 3001:ABCD:ABCD:10::/64 3001:ABCD:ABCD:20::/64
deny ipv6 3001:ABCD:ABCD:20::/64 3001:ABCD:ABCD:10::/64
permit ipv6 any any
ex
int ran e0/2-3
ip access-group AISLAR-10-20 in
ipv6 traffic-filter AISLAR-10-20-V6 in
ex
```

**ALS2 — VLAN 30 y 40**

```bash
ip access-list extended AISLAR-30-40
deny ip 192.168.30.0 0.0.0.255 192.168.40.0 0.0.0.255
deny ip 192.168.40.0 0.0.0.255 192.168.30.0 0.0.0.255
permit ip any any
ex
ipv6 access-list AISLAR-30-40-V6
deny ipv6 3001:ABCD:ABCD:30::/64 3001:ABCD:ABCD:40::/64
deny ipv6 3001:ABCD:ABCD:40::/64 3001:ABCD:ABCD:30::/64
permit ipv6 any any
ex
int ran e0/2-3
ip access-group AISLAR-30-40 in
ipv6 traffic-filter AISLAR-30-40-V6 in
ex
```

Las IPv6 PACL requieren soporte en la imagen del switch; si no está disponible, aplica el filtro IPv6 en las subinterfaces de ambos gateways.

## 20. Resúmenes y redistribución IPv6

R2 anuncia el mismo resumen LAN que R1, sobre su enlace hacia R3.

**R2**

```bash
int e0/1
ip summary-address eigrp 123 192.168.0.0 255.255.192.0
ipv6 summary-address eigrp 123 3001:ABCD:ABCD::/57
ex
```

**R3**

```bash
ipv6 router ospf 1
redistribute eigrp 123 include-connected
ex
ipv6 router eigrp 123
redistribute ospf 1 metric 10000 100 255 1 1500 include-connected
ex
```

**R4**

```bash
ipv6 router ospf 1
redistribute bgp 64600
ex
router bgp 64600
address-family ipv6
redistribute ospf 1
exit-address-family
exit
```

## 21. Preferencia de proveedor y política no-transit

Local Preference controla la salida: mayor valor es mejor. En R4 se prefiere ISP-2 para IPv4 e ISP-1 para IPv6. Un filtro de exportación permite únicamente prefijos propios para evitar que los AS de clientes actúen como tránsito entre ISP.

**R4**

```bash
route-map PREFERIR-ISP2-V4 permit 10
set local-preference 200
ex
route-map PREFERIR-ISP1-V6 permit 10
set local-preference 200
ex
ip prefix-list PROPIAS-V4 permit 192.168.0.0/18
ip prefix-list PROPIAS-V4 permit 192.168.34.0/24
ipv6 prefix-list PROPIAS-V6 permit 3001:ABCD:ABCD::/57
ipv6 prefix-list PROPIAS-V6 permit 3001:ABCD:ABCD:34::/64
router bgp 64600
address-family ipv4
neighbor 201.0.0.2 route-map PREFERIR-ISP2-V4 in
neighbor 200.0.0.2 prefix-list PROPIAS-V4 out
neighbor 201.0.0.2 prefix-list PROPIAS-V4 out
exit-address-family
address-family ipv6
neighbor 3001:ABCD:ABCD:200::2 route-map PREFERIR-ISP1-V6 in
neighbor 3001:ABCD:ABCD:200::2 prefix-list PROPIAS-V6 out
neighbor 3001:ABCD:ABCD:201::2 prefix-list PROPIAS-V6 out
exit-address-family
exit
```

**BR**

```bash
ip prefix-list PROPIAS-V4 permit 205.0.0.0/30
ipv6 prefix-list PROPIAS-V6 permit 3001:ABCD:ABCD:205::/112
router bgp 65000
address-family ipv4
neighbor 202.0.0.2 prefix-list PROPIAS-V4 out
neighbor 203.0.0.2 prefix-list PROPIAS-V4 out
exit-address-family
address-family ipv6
neighbor 3001:ABCD:ABCD:202::2 prefix-list PROPIAS-V6 out
neighbor 3001:ABCD:ABCD:203::2 prefix-list PROPIAS-V6 out
exit-address-family
exit
```

**ISP-1 — MED IPv6**

```bash
ipv6 prefix-list LOOPBACK-ISP1 permit 3001:ABCD:ABCD:8::8/128
route-map MED-500 permit 10
match ipv6 address prefix-list LOOPBACK-ISP1
set metric 500
ex
route-map MED-500 permit 20
ex
router bgp 100
address-family ipv6
neighbor 3001:ABCD:ABCD:200::1 route-map MED-500 out
neighbor 3001:ABCD:ABCD:202::1 route-map MED-500 out
exit-address-family
exit
```

## 22. Redes protegidas de la VPN

Las redes protegidas son distintas de las VLAN del campus. Configura una loopback de prueba en cada peer y anúnciala por EIGRP para disponer de ruta de retorno.

**R1**

```bash
int loopback 10
ip address 172.16.10.1 255.255.255.0
ex
router eigrp 123
network 172.16.10.0 0.0.0.255
passive-interface loopback 10
ex
```

**R2**

```bash
int loopback 20
ip address 172.16.20.1 255.255.255.0
ex
router eigrp 123
network 172.16.20.0 0.0.0.255
passive-interface loopback 20
ex
```

La VPN utiliza parámetros de IOS clásico para el ejercicio. Prueba el tráfico protegido con `ping 172.16.20.1 source 172.16.10.1`, sin confundirlo con el tráfico inter-VLAN.

## 23. VACL en distribución

En DLS1 y DLS2, una VACL refuerza el bloqueo IPv4 de las parejas VLAN 10/20 y VLAN 30/40. La entrada final permite el resto del tráfico.

```bash
ip access-list extended PARES-BLOQUEADOS
permit ip 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255
permit ip 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255
permit ip 192.168.30.0 0.0.0.255 192.168.40.0 0.0.0.255
permit ip 192.168.40.0 0.0.0.255 192.168.30.0 0.0.0.255
ex
vlan access-map AISLAMIENTO 10
match ip address PARES-BLOQUEADOS
action drop
ex
vlan access-map AISLAMIENTO 20
action forward
ex
vlan filter AISLAMIENTO vlan-list 10,20,30,40
```

El filtrado IPv6 permanece en las ACL de acceso o en ambos gateways, según soporte de la plataforma. Para protocolos no IP, identifica las MAC de los equipos con `show mac address-table` y aplica la política MAC correspondiente; no utilices una MAC ACL como sustituto del filtro IP.

## 24. Puertos sin uso

Revisa las interfaces antes de desactivarlas para no interrumpir miembros de EtherChannel ni uplinks. En los puertos que no figuran en la topología y no tienen conexión autorizada, aplica `shutdown`.

```bash
do show interfaces status
do show etherchannel summary
do show cdp neighbors
```

## Verificación

### Campus y seguridad

```bash
show vlan brief
show interfaces trunk
show etherchannel summary
show spanning-tree mst configuration
show spanning-tree mst 2
show spanning-tree mst 4
show ip dhcp snooping
show ip dhcp snooping binding
show vlan access-map
show vlan filter
show port-security
```

DLS1 debe ser raíz de instancia 2 y DLS2 de instancia 4. Comprueba que los clientes de VLAN 10/20 y VLAN 30/40 no puedan intercambiar tráfico entre los pares bloqueados.

### Gateways y failover

```bash
show standby brief
show standby
show ip sla statistics
show track
```

R2 debe estar activo en IPv4 y R1 en IPv6. Una falla del destino de IP SLA en R2 debe reducir su prioridad IPv4 a 80. Una caída del enlace ascendente de R1 debe hacer lo mismo con sus grupos IPv6.

### DHCP y routing

```bash
show ip dhcp binding
show ip route
show ipv6 route
show ip eigrp neighbors
show ipv6 eigrp neighbors
show ip ospf neighbor
show ipv6 ospf neighbor
show ip bgp summary
show bgp ipv6 unicast summary
show route-map
```

Los clientes deben recibir la VIP `.10` como gateway, sin que DHCP asigne esa dirección. En R4, comprueba la preferencia de ISP-2 en IPv4 e ISP-1 en IPv6 y confirma que solo se exportan prefijos propios.

### VPN

```bash
show crypto isakmp sa
show crypto ipsec sa
show crypto map
```

Genera tráfico desde `172.16.10.0/24` hacia `172.16.20.0/24`. Los contadores de encapsulado y desencapsulado deben aumentar en ambos peers.

# Conclusión

La disponibilidad depende de que EtherChannel, MSTP, HSRP y el routing converjan de forma coherente. El filtrado y la VPN aportan aislamiento y confidencialidad, mientras las políticas BGP separan la preferencia de salida del control de qué prefijos se exportan.
