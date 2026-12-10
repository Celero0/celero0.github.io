+++
draft = false
title = "Caso de Estudio 2: Routing y Switching Corporativo"
date = 2026-11-17T12:00:00Z
description = "Campus dual-stack con EtherChannel, Rapid PVST+, DHCP Snooping, OSPF, EIGRP y MP-BGP con manipulación de MED y AS_PATH."
weight = 11
tags = []
categories = []
slug = ""
authors = []
externalLink = ""
series = []
+++
---
- Tags: #CCNP #EtherChannel #RapidPVST #OSPF #EIGRP #BGP #IPv6

---

# Introducción

Este caso de estudio integra una **red de campus dual-stack** con dos switches de acceso y un switch multilayer. La conectividad hacia una sucursal remota atraviesa un dominio OSPF, otro EIGRP y dos sistemas autónomos externos.

El desarrollo recorre switching, seguridad de acceso, DHCP centralizado y enrutamiento entre dominios. Al final se manipulan **MED y AS_PATH** para observar cómo cambian los atributos de las rutas BGP.

- **ALS1 y ALS2**: acceso para las VLAN 10, 20, 30 y 40.
- **MLS**: gateway inter-VLAN y extremo del dominio OSPF.
- **RA**: servidor DHCP y frontera OSPF/EIGRP.
- **RB (AS 200)**: borde EIGRP/BGP.
- **ISP (AS 100)** y **BR (AS 65500)**: conectividad externa y loopback de prueba `8.8.8.8/32`.

Los enlaces externos y la loopback de BR parten direccionados según la topología. Los bloques se ejecutan desde configuración global; los comandos `show` y las pruebas de conectividad se utilizan en modo EXEC.

# Topología

<img alt="Captura de Caso de Estudio 2: Routing y Switching Corporativo: Topología" width="897" height="613" decoding="async" src="/images/Pasted image 20250526192747.png" style="width:100%; height:auto; display:block; margin:auto;">

# Requerimientos

**A. Configuración de Switching Básico**

- Implementar microsegmentación de dominio de broadcast, según ID propuesto y nombre de referencia.
- Permitir el paso de VLANs creadas por interfaces correspondientes.
- Desactivar DTP en todas las interfaces de los SW.
- Asignar las interfaces correspondientes a las VLANs de datos.
- Implementar algún tipo de seguridad que permita desactivar la puerta del SW en caso que exceda la cantidad máxima de MAC por defecto que tiene los SW.
- Implementar solución de agregado de enlace L2, en base a protocolos propuestos. Toda conexión que comience en MLS deberá negociar de forma automática. Solo debe pasar las VLAN de datos respectivas.

**B. Configuración de Switching Intermedio**

- Implementar RPVST+ en todos los SW.
- Por políticas de la empresa la VLAN10 y VLAN20, deben ser root a través de ALS1 y root secondary a través de ALS2.
- Por políticas de la empresa la VLAN30 y VLAN40, deben ser root a través de ALS2 y root secondary a través de ALS1.
- Limitar a 2 mensajes DHCP por segundo en los puertos de acceso; al superar el límite, el puerto debe pasar a err-disable.
- Reducir a la mitad los temporizadores de protocolo RPVST+.
- Implementar mecanismos de estabilización de STP en interfaces de equipos finales, según corresponda.

**C. Configuración de Enrutamiento**

- Implementar protocolos de enrutamiento propuestos en IPv4/IPv6, configurando interfaces pasivas según corresponda.
- Utilizar a router RA para asignar IPv4 por DHCP a los equipos finales. Se ha solicitado excluir las primeras 5 direcciones IP.
- Implementar solución de MP-BGP para garantizar que sucursal principal alcance a red remota de equipo BR en IPv4/IPv6. Las loopbacks deben participar como prefijos para BGP.
- En router BR, manipular atributo MED, donde la loopback tenga una métrica 50 para IPv4 y de 100 para IPv6. Realizar manipulación mediante mapas de rutas.
- En router ISP, deberá manipular atributo AS-PATH donde hacia BR tenga dos saltos adicionales en el atributo solicitado para IPv6.
- La redistribución entre protocolo estado de enlace y vector distancia a nivel IPv4 será mediante mapas de rutas. Para el caso de IPv6 será de manera directa.
- La redistribución entre protocolos de enrutamiento IGP y EGP a nivel de IPv4/IPv6 será de manera directa.
- Comprobar conectividad completa en la topología.

# Desarrollo

## 1. Configuración de VLANs

<img alt="Captura de Caso de Estudio 2: Routing y Switching Corporativo: 1. Configuración de VLANs" width="289" height="240" loading="lazy" decoding="async" src="/images/Pasted image 20250526193215.png" style="width:100%; height:auto; display:block; margin:auto;">

**ALS1**

```bash
en
conf t
vlan 10
name ENCOR
vlan 20
name ENARSI
vlan 30
name ROUTE
vlan 40
name SWITCH
ex
int ran e0/2-3
duplex half
ex
```

**ALS2**

```bash
en
conf t
vlan 10
name ENCOR
vlan 20
name ENARSI
vlan 30
name ROUTE
vlan 40
name SWITCH
ex
int ran e0/2-3
duplex half
ex
```

**MLS**

```bash
en
conf t
vlan 10
name ENCOR
vlan 20
name ENARSI
vlan 30
name ROUTE
vlan 40
name SWITCH
ex
```

## 2. Configuración etherchannel

**ALS1**

```bash
int ran e1/0-1
channel-group 2 mode passive
ex
int ran e0/0-1
channel-group 6 mode on
ex
```

**ALS2**

```bash
int ran e1/2-3
channel-group 4 mode auto
ex
int ran e0/0-1
channel-group 6 mode on
ex
```

**MLS**

```bash
int ran e1/2-3
channel-group 4 mode desirable
ex
int ran e1/0-1
channel-group 2 mode active
ex
```

## 3. Configuración de troncales

**ALS1**

```bash
int ran e1/0-1, e0/0-1
sw tr encap dot1q
sw mo tr
sw tr all vlan 10,20,30,40
sw nonego
no shut
ex
```

**ALS2**

```bash
int ran e1/2-3, e0/0-1
sw tr encap dot1q
sw mo tr
sw tr all vlan 10,20,30,40
sw nonego
no shut
ex
```

**MLS**

```bash
int ran e1/2-3, e1/0-1
sw tr encap dot1q
sw mo tr
sw tr all vlan 10,20,30,40
sw nonego
no shut
ex
```

## 4. Configuración de enlace acceso y seguridad

**ALS1**

```bash
int e0/2
sw mo acc
sw acc vlan 10
sw port-security
sw port-security maximum 1
sw port-security violation shutdown
spanning-tree bpduguard enable
spanning-tree bpdufilter enable
spanning-tree portfast
no shut
ex
int e0/3
sw mo acc
sw acc vlan 20
sw port-security
sw port-security maximum 1
sw port-security violation shutdown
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
sw port-security maximum 1
sw port-security violation shutdown
spanning-tree bpduguard enable
spanning-tree bpdufilter enable
spanning-tree portfast
no shut
ex
int e0/3
sw mo acc
sw acc vlan 40
sw port-security
sw port-security maximum 1
sw port-security violation shutdown
spanning-tree bpduguard enable
spanning-tree bpdufilter enable
spanning-tree portfast
no shut
ex
```

## 5. Configuración RPVST+ y temporizadores

**ALS1**

```bash
spanning-tree mode rapid-pvst
vtp mode transparent
spanning-tree vlan 10 hello-time 1
spanning-tree vlan 10 forward-time 8
spanning-tree vlan 10 max-age 10
spanning-tree vlan 20 hello-time 1
spanning-tree vlan 20 forward-time 8
spanning-tree vlan 20 max-age 10
spanning-tree vlan 30 hello-time 1
spanning-tree vlan 30 forward-time 8
spanning-tree vlan 30 max-age 10
spanning-tree vlan 40 hello-time 1
spanning-tree vlan 40 forward-time 8
spanning-tree vlan 40 max-age 10
```

**ALS2**

```bash
spanning-tree mode rapid-pvst
vtp mode transparent
spanning-tree vlan 10 hello-time 1
spanning-tree vlan 10 forward-time 8
spanning-tree vlan 10 max-age 10
spanning-tree vlan 20 hello-time 1
spanning-tree vlan 20 forward-time 8
spanning-tree vlan 20 max-age 10
spanning-tree vlan 30 hello-time 1
spanning-tree vlan 30 forward-time 8
spanning-tree vlan 30 max-age 10
spanning-tree vlan 40 hello-time 1
spanning-tree vlan 40 forward-time 8
spanning-tree vlan 40 max-age 10
```

**MLS**

```bash
spanning-tree mode rapid-pvst
vtp mode transparent
spanning-tree vlan 10 hello-time 1
spanning-tree vlan 10 forward-time 8
spanning-tree vlan 10 max-age 10
spanning-tree vlan 20 hello-time 1
spanning-tree vlan 20 forward-time 8
spanning-tree vlan 20 max-age 10
spanning-tree vlan 30 hello-time 1
spanning-tree vlan 30 forward-time 8
spanning-tree vlan 30 max-age 10
spanning-tree vlan 40 hello-time 1
spanning-tree vlan 40 forward-time 8
spanning-tree vlan 40 max-age 10
```

## 6. Configuración Root STP

**ALS1**

```bash
spanning-tree vlan 10,20 root primary
spanning-tree vlan 30,40 root secondary
```

**ALS2**

```bash
spanning-tree vlan 10,20 root secondary
spanning-tree vlan 30,40 root primary
```

## 7. Filtrado de dhcp en Switch

DHCP Snooping valida las respuestas del servidor y limita a 2 mensajes DHCP por segundo en los puertos de acceso. Los enlaces hacia el servidor se marcan como confiables.

**ALS1**

```bash
ip dhcp snooping
ip dhcp snooping vlan 10,20
int ran e0/2-3
ip dhcp snooping limit rate 2
ex
int ran e1/0-1, e0/0-1
ip dhcp snooping trust
ex
```

**ALS2**

```bash
ip dhcp snooping
ip dhcp snooping vlan 30,40
int ran e0/2-3
ip dhcp snooping limit rate 2
ex
int ran e0/0-1, e1/2-3
ip dhcp snooping trust
ex
```

## 8. Realizar Ruteo con Switch Capa 3

**MLS**

```bash
ip routing
ipv6 unicast-routing
```

## 9. Configuración IP layer 3

**MLS**

```bash
int e0/2
no sw
ip add 192.168.13.1 255.255.255.252
ipv6 add 3001:ACAD:ACAD:13::1/112
no shut
```

## 10. Direccionamiento de RA y RB

**RA**

```bash
en
conf t
ipv6 unicast-routing
no router ospf 1
no ipv6 router ospf 1
no interface loopback 1
int e0/2
ip add 192.168.13.2 255.255.255.252
ipv6 add 3001:ACAD:ACAD:13::2/112
no shut
ex
int e0/0
ip add 172.16.100.1 255.255.255.0
ipv6 add 3001:ACAD:ACAD:100::1/64
no shut
ex
```

**RB**

```bash
en
conf t
ipv6 unicast-routing
int e0/0
ip add 172.16.100.2 255.255.255.0
ipv6 add 3001:ACAD:ACAD:100::2/64
no shut
ex
```

## 11. Configuración DHCP

**RA**

```bash
ip dhcp excluded-address 172.16.10.1 172.16.10.5
ip dhcp excluded-address 172.16.20.1 172.16.20.5
ip dhcp excluded-address 172.16.30.1 172.16.30.5
ip dhcp excluded-address 172.16.40.1 172.16.40.5
ip dhcp pool VLAN10
network 172.16.10.0 255.255.255.0
default-router 172.16.10.1
ex
ip dhcp pool VLAN20
network 172.16.20.0 255.255.255.0
default-router 172.16.20.1
ex
ip dhcp pool VLAN30
network 172.16.30.0 255.255.255.0
default-router 172.16.30.1
ex
ip dhcp pool VLAN40
network 172.16.40.0 255.255.255.0
default-router 172.16.40.1
ex
```

## 12. Configuración OSPF y SVI

**MLS**

```bash
router ospf 1
router-id 1.1.1.1
network 192.168.13.0 0.0.0.3 area 0
network 172.16.10.0 0.0.0.255 area 0
network 172.16.20.0 0.0.0.255 area 0
network 172.16.30.0 0.0.0.255 area 0
network 172.16.40.0 0.0.0.255 area 0
passive-interface vlan10
passive-interface vlan20
passive-interface vlan30
passive-interface vlan40
ex
ipv6 router ospf 1
router-id 1.1.1.1
passive-interface vlan10
passive-interface vlan20
passive-interface vlan30
passive-interface vlan40
ex
int e0/2
ipv6 ospf 1 area 0
ex
int vlan 10
ip add 172.16.10.1 255.255.255.0
ipv6 add 3001:ACAD:ACAD:10::1/64
no shut
ipv6 ospf 1 area 0
ex
int vlan 20
ip add 172.16.20.1 255.255.255.0
ipv6 add 3001:ACAD:ACAD:20::1/64
no shut
ipv6 ospf 1 area 0
ex
int vlan 30
ip add 172.16.30.1 255.255.255.0
ipv6 add 3001:ACAD:ACAD:30::1/64
no shut
ipv6 ospf 1 area 0
ex
int vlan 40
ip add 172.16.40.1 255.255.255.0
ipv6 add 3001:ACAD:ACAD:40::1/64
no shut
ipv6 ospf 1 area 0
ex
```

## 13. IP HELPER EN LAYER 3

**MLS**

```bash
int vlan 10
ip helper-address 192.168.13.2
ex
int vlan 20
ip helper-address 192.168.13.2
ex
int vlan 30
ip helper-address 192.168.13.2
ex
int vlan 40
ip helper-address 192.168.13.2
ex
```

**RA**

```bash
router ospf 1
router-id 2.2.2.2
network 192.168.13.0 0.0.0.3 area 0
ex
ipv6 router ospf 1
router-id 2.2.2.2
ex
int e0/2
ipv6 ospf 1 area 0
ex
```

## 14. Configuración EIGRP

**RA**

```bash
router eigrp 123
eigrp router-id 2.2.2.2
network 172.16.100.0 0.0.0.255
ex
ipv6 router eigrp 123
eigrp router-id 2.2.2.2
ex
int e0/0
ipv6 eigrp 123
ex
```

**RB**

```bash
router eigrp 123
eigrp router-id 3.3.3.3
network 172.16.100.0 0.0.0.255
ex
ipv6 router eigrp 123
eigrp router-id 3.3.3.3
ex
int e0/0
ipv6 eigrp 123
ex
```

## 15. MP-BGP dual-stack

Implementar solución de MP-BGP para garantizar que sucursal principal alcance a red remota de equipo BR en IPv4/IPv6. Las loopbacks deben participar como prefijos para BGP.

**BR**

```bash
ipv6 unicast-routing
router bgp 65500
 neighbor 220.50.0.2 remote-as 100
 neighbor 3001:ACAD:ACAD:220::2 remote-as 100
 address-family ipv4
  network 8.8.8.8 mask 255.255.255.255
  neighbor 220.50.0.2 activate
 exit-address-family
 address-family ipv6
  network 3001:ACAD:ACAD:8::8/128
  neighbor 3001:ACAD:ACAD:220::2 activate
 exit-address-family
```

**ISP**

```bash
ipv6 unicast-routing
router bgp 100
 neighbor 220.50.0.1 remote-as 65500
 neighbor 3001:ACAD:ACAD:220::1 remote-as 65500
 address-family ipv4
  neighbor 220.50.0.1 activate
 exit-address-family
 address-family ipv6
  neighbor 3001:ACAD:ACAD:220::1 activate
 exit-address-family
```

**RB**

```bash
ipv6 unicast-routing
router bgp 200
neighbor 219.50.0.2 remote-as 100
neighbor 3001:ACAD:ACAD:219::2 remote-as 100
address-family ipv4
neighbor 219.50.0.2 activate
exit-address-family
address-family ipv6
neighbor 3001:ACAD:ACAD:219::2 activate
exit-address-family
```

## 16. Routemap MED

En router BR, manipular atributo MED, donde la loopback tenga una métrica 50 para IPv4 y de 100 para IPv6. Realizar manipulación mediante mapas de rutas.

**BR**

```bash
ip prefix-list LOOPBACK-IPv4 permit 8.8.8.8/32
route-map SET-MED-IPv4 permit 10
match ip address prefix-list LOOPBACK-IPv4
set metric 50
ex
router bgp 65500
address-family ipv4
network 8.8.8.8 mask 255.255.255.255
neighbor 220.50.0.2 route-map SET-MED-IPv4 out
exit-address-family
exit

ipv6 prefix-list LOOPBACK-IPv6 permit 3001:ACAD:ACAD:8::8/128
route-map SET-MED-IPv6 permit 10
match ipv6 address prefix-list LOOPBACK-IPv6
set metric 100
ex
router bgp 65500
address-family ipv6
network 3001:ACAD:ACAD:8::8/128
neighbor 3001:ACAD:ACAD:220::2 route-map SET-MED-IPv6 out
exit
```

**ISP**

En router ISP, deberá manipular atributo AS-PATH donde hacia BR tenga dos saltos adicionales en el atributo solicitado para IPv6.

*Explicación el comando set as-path prepend 100 100 , agrega dos saltos extra, el 100 es por el AS del router ISP y dos veces porque piden dos saltos*

```bash
route-map AS-PATH-MODIFY-IPv6 permit 10
set as-path prepend 100 100
ex
router bgp 100
address-family ipv6
neighbor 3001:ACAD:ACAD:220::1 route-map AS-PATH-MODIFY-IPv6 out
exit
```

## 17. DHCP Snooping en el switch multilayer

El MLS conecta con el servidor DHCP de RA. Confía únicamente en ese enlace de entrada y mantiene Snooping activo en las VLAN de datos.

**MLS**

```bash
ip dhcp snooping
ip dhcp snooping vlan 10,20,30,40
int e0/2
ip dhcp snooping trust
ex
```

## 18. Redistribución OSPF y EIGRP

RA selecciona las redes del campus mediante prefix-list y utiliza route-maps en IPv4. En IPv6 se incluyen las redes conectadas del protocolo de origen.

**RA — IPv4**

```bash
ip prefix-list REDISTRIBUIR-OSPF permit 192.168.13.0/30
ip prefix-list REDISTRIBUIR-OSPF permit 172.16.10.0/24
ip prefix-list REDISTRIBUIR-OSPF permit 172.16.20.0/24
ip prefix-list REDISTRIBUIR-OSPF permit 172.16.30.0/24
ip prefix-list REDISTRIBUIR-OSPF permit 172.16.40.0/24
route-map OSPF-TO-EIGRP permit 10
match ip address prefix-list REDISTRIBUIR-OSPF
set metric 10000 100 255 1 1500
ex
ip prefix-list REDISTRIBUIR-EIGRP permit 172.16.100.0/24
ip prefix-list REDISTRIBUIR-EIGRP permit 8.8.8.8/32
route-map EIGRP-TO-OSPF permit 10
match ip address prefix-list REDISTRIBUIR-EIGRP
set metric 100
ex
router eigrp 123
redistribute ospf 1 route-map OSPF-TO-EIGRP
ex
router ospf 1
redistribute eigrp 123 subnets route-map EIGRP-TO-OSPF
ex
```

**RA — IPv6**

```bash
ipv6 router ospf 1
redistribute eigrp 123 include-connected
ex
ipv6 router eigrp 123
redistribute ospf 1 metric 10000 100 255 1 1500 include-connected
ex
```

## 19. Redistribución IGP y BGP

RB exporta el dominio EIGRP y distribuye las rutas externas a la sede. ISP activa también la sesión IPv6 hacia RB.

**RB**

```bash
router bgp 200
address-family ipv4
redistribute eigrp 123
exit-address-family
address-family ipv6
redistribute eigrp 123
exit-address-family
exit
router eigrp 123
redistribute bgp 200 metric 10000 100 255 1 1500
ex
ipv6 router eigrp 123
redistribute bgp 200 metric 10000 100 255 1 1500
ex
```

**ISP**

```bash
router bgp 100
neighbor 219.50.0.1 remote-as 200
neighbor 3001:ACAD:ACAD:219::1 remote-as 200
address-family ipv4
neighbor 219.50.0.1 activate
exit-address-family
address-family ipv6
neighbor 3001:ACAD:ACAD:219::1 activate
exit-address-family
exit
```

## Verificación

### Switching y DHCP

```bash
show vlan brief
show interfaces trunk
show etherchannel summary
show spanning-tree vlan 10
show spanning-tree vlan 30
show ip dhcp snooping
show ip dhcp snooping binding
show port-security
```

ALS1 debe ser raíz para VLAN 10/20 y ALS2 para VLAN 30/40. Los canales deben agrupar sus enlaces físicos y permitir las cuatro VLAN.

En RA, comprueba los préstamos y los pools:

```bash
show ip dhcp binding
show ip dhcp pool
```

### Vecindades y redistribución

```bash
show ip ospf neighbor
show ipv6 ospf neighbor
show ip eigrp neighbors
show ipv6 eigrp neighbors
show ip route
show ipv6 route
show route-map
```

### BGP y conectividad

```bash
show ip bgp summary
show bgp ipv6 unicast summary
show ip bgp 8.8.8.8
show bgp ipv6 unicast 3001:ACAD:ACAD:8::8/128
ping 8.8.8.8
ping 3001:ACAD:ACAD:8::8
```

En ISP, la ruta de BR debe llevar MED 50 en IPv4 y 100 en IPv6. En BR, los anuncios IPv6 recibidos del ISP incorporan dos repeticiones adicionales de AS 100.

# Conclusión

El caso de estudio reúne switching redundante, direccionamiento dinámico y tres dominios de enrutamiento. La validación debe hacerse por capas: primero VLAN y EtherChannel, después gateways y DHCP, luego vecindades y redistribución, y finalmente atributos BGP y conectividad dual-stack.
