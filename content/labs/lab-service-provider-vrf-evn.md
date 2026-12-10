+++
draft = false
title = "Servicios de Service Provider: VRF-Lite y EVN"
date = 2026-11-22T12:00:00Z
description = "Segmentación de clientes con VRF-Lite y EVN, direcciones superpuestas, troncales virtuales y routing independiente con OSPF y EIGRP named."
weight = 13
tags = []
categories = []
slug = ""
authors = []
externalLink = ""
series = []
+++
---
- Tags: #ServiceProvider #VRF #VRFLite #EVN #OSPF #EIGRP

---

# Introducción

Este laboratorio separa dos clientes sobre una misma infraestructura mediante **VRF-Lite y Easy Virtual Network (EVN)**. Los clientes reutilizan las mismas subredes, pero mantienen tablas de enrutamiento independientes.

La VLAN 10 pertenece a **CLIENTE-A**, que utiliza EIGRP named AS 1. La VLAN 20 pertenece a **CLIENTE-B**, que utiliza OSPF área 0. EVN transporta ambas redes virtuales por los enlaces PE1–INTERNET–PE2.

- **SW-1/SW-2**: acceso por VLAN y troncales 802.1Q hacia los PE.
- **PE1**: LAN `192.168.10.0/24`; **PE2**: LAN `192.168.11.0/24`.
- **INTERNET**: tránsito de las dos VRF, sin mezclar las tablas de clientes.
- **Tránsito**: `20.20.20.0/24` y `30.30.30.0/24`.

EVN requiere una imagen IOS compatible con `vnet trunk` y `vnet tag`; no todas las plataformas de laboratorio ofrecen estas funciones.

# Topología

<img alt="Captura de Servicios de Service Provider: VRF-Lite y EVN: Topología" width="1685" height="365" decoding="async" src="/images/Pasted image 20251120163833.png" style="width:100%; height:auto; display:block; margin:auto;">

# Requerimientos

- Crear microsegmentación de dominios de broadcast, según lo propuesto en la topología.
- A nivel de interfaz de acceso configurar seguridad de puerto dinámica, además de que los equipos eventualmente solo podrán solicitar un máximo de 2 IP, además de tener implementado mecanismos de estabilización de STP.
- A nivel de troncales, este no deberá tener negociación automática.
- En los routers PE crear dos VRF, con nombres a elección.
- Asociar las interfaces a las VRF solicitadas.
- Asignar direccionamiento IP.
- Implementar EVN, asignando número de TAG a las VRF creadas.
- Enlaces que conectan entre PE e Internet deberán tener configuración de EVN trunk.
- Implementar protocolos de enrutamiento IGP, procurando asociar a la VRF respectiva, enrutando de la manera más exacta posible. No olvide configurar interfaces pasivas según corresponda.
- Comprobar conectividad completa en la topología.

# Desarrollo

## 1. Creación de VLANs

- Crear microsegmentación de dominios de broadcast, según lo propuesto en la topología.

**SW-1**

```bash
en
conf t
vlan 10,20
ex
vtp mode transparent
```

**SW-2**

```bash
en
conf t
vlan 10,20
ex
vtp mode transparent
```

## 2. Configuración enlaces de acceso

- A nivel de interfaz de acceso configurar seguridad de puerto dinámica, además de que los puertos de acceso aprenderán un máximo de 2 MAC, además de tener implementado mecanismos de estabilización de STP.

**SW-1**

```bash
int e0/0
sw mo acc
sw acc vlan 10
sw port-security
switchport port-security mac-address sticky
switchport port-security maximum 2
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
switchport port-security maximum 2
spanning-tree bpduguard enable
spanning-tree bpdufilter enable
spanning-tree portfast
no shut
ex
```

**SW-2**

```bash
int e0/2
sw mo acc
sw acc vlan 10
sw port-security
switchport port-security mac-address sticky
switchport port-security maximum 2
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
switchport port-security maximum 2
spanning-tree bpduguard enable
spanning-tree bpdufilter enable
spanning-tree portfast
no shut
ex
```

## 3. Configuración de enlaces troncales

- A nivel de troncales, este no deberá tener negociación automática.

**SW-1**

```bash
int e0/2
sw mo tr
sw tr encapsulation dot1q
sw tr all vlan 10,20
sw nonegotiate
no shut
ex
```

**SW-2**

```bash
int e0/0
sw mo tr
sw tr encapsulation dot1q
sw tr all vlan 10,20
sw nonegotiate
no shut
ex
```

## 4. Creación de VRF-LITE

- En los routers PE crear dos VRF, con nombres a elección.

Primeramente creamos la VRF en el router, y habilitamos el ipv4

**PE1**

```bash
vrf definition CLIENTE-A
address-family ipv4
exit-address-family
ex
vrf definition CLIENTE-B
address-family ipv4
exit-address-family
ex
```

**PE2**

```bash
vrf definition CLIENTE-A
address-family ipv4
exit-address-family
ex
vrf definition CLIENTE-B
address-family ipv4
exit-address-family
ex
```

## 5. Asignación VRF a interfaz

- Asignar direccionamiento IP.
- Asociar las interfaces a las VRF solicitadas.

Asignamos VRF-LITE en las interfaces, en este caso será en subinterfaces.

<img alt="Captura de Servicios de Service Provider: VRF-Lite y EVN: 5. Asignación VRF a interfaz" width="956" height="556" loading="lazy" decoding="async" src="/images/Pasted image 20251120212141.png" style="width:100%; height:auto; display:block; margin:auto;">

**PE1**

```bash
int e0/2.10
encapsulation dot1Q 10
vrf forwarding CLIENTE-A
ip add 192.168.10.1 255.255.255.0
no shut
ex
int e0/2.20
encapsulation dot1Q 20
vrf forwarding CLIENTE-B
ip add 192.168.10.1 255.255.255.0
no shut
ex
```

Asignamos VRF-LITE en las interfaces, en este caso será en subinterfaces.

<img alt="Captura de Servicios de Service Provider: VRF-Lite y EVN: PE1" width="883" height="517" loading="lazy" decoding="async" src="/images/Pasted image 20251120212236.png" style="width:100%; height:auto; display:block; margin:auto;">

**PE2**

```bash
int e0/0.10
encapsulation dot1Q 10
vrf forwarding CLIENTE-A
ip add 192.168.11.1 255.255.255.0
no shut
ex
int e0/0.20
encapsulation dot1Q 20
vrf forwarding CLIENTE-B
ip add 192.168.11.1 255.255.255.0
no shut
ex
```

## 6. Creación y asignación de VRF en R-INTERNET

Acá haremos lo mismo que en los routers `PE1` y `PE2`, pero con el Router INTERNET

<img alt="Captura de Servicios de Service Provider: VRF-Lite y EVN: 6. Creación y asignación de VRF en R-INTERNET" width="1014" height="546" loading="lazy" decoding="async" src="/images/Pasted image 20251120212700.png" style="width:100%; height:auto; display:block; margin:auto;">

Creación VRF

**INTERNET**

```bash
en
conf t
vrf definition CLIENTE-A
address-family ipv4
exit-address-family
ex
vrf definition CLIENTE-B
address-family ipv4
exit-address-family
ex
```

## 7. Creación EVN

- Implementar EVN, asignando número de TAG a las VRF creadas.

**PE1**

```bash
vrf definition CLIENTE-A
vnet tag 100
ex
vrf definition CLIENTE-B
vnet tag 200
ex
```

**INTERNET**

```bash
vrf definition CLIENTE-A
vnet tag 100
ex
vrf definition CLIENTE-B
vnet tag 200
ex
```

**PE2**

```bash
vrf definition CLIENTE-A
vnet tag 100
ex
vrf definition CLIENTE-B
vnet tag 200
ex
```

## 8. Asociar EVN troncal

- Enlaces que conectan entre PE e Internet deberán tener configuración de EVN trunk.

<img alt="Captura de Servicios de Service Provider: VRF-Lite y EVN: 8. Asociar EVN troncal" width="989" height="470" loading="lazy" decoding="async" src="/images/Pasted image 20251120214330.png" style="width:100%; height:auto; display:block; margin:auto;">

**PE1**

```bash
int e0/0
vnet trunk
ex
```

**INTERNET**

```bash
int ran e0/0-1
vnet trunk
ex
```

**PE2**

```bash
int e0/1
vnet trunk
ex
```

## 9. Creación de OSPF en VRF

- Implementar protocolos de enrutamiento IGP, procurando asociar a la VRF respectiva, enrutando de la manera más exacta posible. No olvide configurar interfaces pasivas según corresponda.

<img alt="Captura de Servicios de Service Provider: VRF-Lite y EVN: 9. Creación de OSPF en VRF" width="989" height="470" loading="lazy" decoding="async" src="/images/Pasted image 20251120214330.png" style="width:100%; height:auto; display:block; margin:auto;">

**PE1**

```bash
router ospf 1 vrf CLIENTE-B
router-id 1.1.1.1
network 192.168.10.0 0.0.0.255 area 0
network 20.20.20.0 0.0.0.255 area 0
passive-interface e0/2.20
ex
```

**INTERNET**

```bash
router ospf 1 vrf CLIENTE-B
router-id 2.2.2.2
network 30.30.30.0 0.0.0.255 area 0
network 20.20.20.0 0.0.0.255 area 0
ex
```

**PE2**

```bash
router ospf 1 vrf CLIENTE-B
router-id 3.3.3.3
network 192.168.11.0 0.0.0.255 area 0
network 30.30.30.0 0.0.0.255 area 0
passive-interface e0/0.20
ex
```

## 10. EIGRP named en CLIENTE-A

Cada router utiliza una address-family asociada a CLIENTE-A. Los enlaces LAN son pasivos y los enlaces EVN mantienen la vecindad.

**PE1**

```bash
router eigrp TSHOOT
address-family ipv4 unicast vrf CLIENTE-A autonomous-system 1
network 192.168.10.0 0.0.0.255
network 20.20.20.0 0.0.0.255
af-interface e0/2.10
passive-interface
exit-af-interface
exit-address-family
exit
```

**INTERNET**

```bash
router eigrp TSHOOT
address-family ipv4 unicast vrf CLIENTE-A autonomous-system 1
network 20.20.20.0 0.0.0.255
network 30.30.30.0 0.0.0.255
exit-address-family
exit
```

**PE2**

```bash
router eigrp TSHOOT
address-family ipv4 unicast vrf CLIENTE-A autonomous-system 1
network 192.168.11.0 0.0.0.255
network 30.30.30.0 0.0.0.255
af-interface e0/0.10
passive-interface
exit-af-interface
exit-address-family
exit
```

## 11. Direccionamiento del tránsito EVN

Las interfaces físicas de tránsito se activan y llevan la dirección base del enlace. EVN utiliza los tags 100 y 200 para distinguir las redes virtuales.

**PE1**

```bash
int e0/2
no shutdown
ex
int e0/0
ip address 20.20.20.1 255.255.255.0
vnet trunk
no shutdown
ex
```

**INTERNET**

```bash
int e0/0
ip address 20.20.20.2 255.255.255.0
vnet trunk
no shutdown
ex
int e0/1
ip address 30.30.30.2 255.255.255.0
vnet trunk
no shutdown
ex
```

**PE2**

```bash
int e0/0
no shutdown
ex
int e0/1
ip address 30.30.30.1 255.255.255.0
vnet trunk
no shutdown
ex
```

## Verificación

### Switching y separación de tablas

```bash
show vlan brief
show interfaces trunk
show port-security
show vrf
show vrf detail
show ip route vrf CLIENTE-A
show ip route vrf CLIENTE-B
```

Los prefijos pueden repetirse entre las VRF. La tabla global no debe actuar como puente entre ambos clientes.

### Vecindades

```bash
show ip ospf 1 neighbor
show eigrp address-family ipv4 vrf CLIENTE-A neighbors
show running-config | section vrf definition
show running-config interface Ethernet0/0
```

### Conectividad por VRF

Desde PE1:

```bash
ping vrf CLIENTE-A 192.168.11.1 source 192.168.10.1
ping vrf CLIENTE-B 192.168.11.1 source 192.168.10.1
```

Valida cada cliente de forma independiente, usando el selector `vrf` en las pruebas. Las etiquetas EVN 100 y 200 deben coincidir en los tres routers.

# Conclusión

VRF-Lite permite reutilizar direccionamiento sin mezclar rutas. EVN simplifica el transporte de las redes virtuales entre routers, y la separación de OSPF y EIGRP demuestra que cada cliente conserva su propio plano de control.
