+++
draft = false
title = "Implementación de DMVPN en una Red Corporativa"
date = 2026-11-26T12:00:00Z
description = "DMVPN fase 3 con mGRE, NHRP, IPSec y EIGRP autenticado, integrada con un pseudowire MPLS, Multilink PPP y EtherChannel."
weight = 15
tags = []
categories = []
slug = ""
authors = []
externalLink = ""
series = []
+++
---
- Tags: #DMVPN #mGRE #NHRP #IPSec #EIGRP #MPLS #Multilink

---

# Introducción

Este laboratorio combina dos servicios WAN: una **MPLS L2VPN** entre las sucursales ENCOR y una **DMVPN fase 3** que incorpora las sucursales ENARSI. El hub es CE2 y los spokes son R2 y R3.

La red incluye Multilink PPP, DHCP con relay, EtherChannel, EIGRP AS 10 autenticado y protección IPSec del túnel mGRE. NHRP relaciona las direcciones del overlay con las direcciones reales de los peers.

| Equipo | Rol DMVPN | Tunnel0 | Dirección NBMA |
|---|---|---|---|
| CE2 | Hub | `172.16.100.1/29` | `209.50.0.1` |
| R2 | Spoke | `172.16.100.2/29` | `218.50.0.1` |
| R3 | Spoke | `172.16.100.3/29` | `219.50.0.2` |

El circuito MPLS extiende `172.16.12.0/24` entre CE1 y CE2. R1 conecta la LAN `172.16.10.0/24` por Multilink 4 y CE2 ofrece la VLAN 22, `172.16.22.0/24`.

Los enlaces físicos del underlay y las LAN parten direccionados según la topología. Las rutas estáticas deben mantener alcanzables las direcciones NBMA sin depender de Tunnel0.

Los parámetros IKEv1 y autenticación MD5 de EIGRP se utilizan para practicar en una imagen IOS clásica. En un despliegue actual se deben seleccionar protocolos y suites criptográficas acordes a la política de seguridad.

# Topología

<img alt="Captura de Implementación de DMVPN en una Red Corporativa: Topología" width="1709" height="786" decoding="async" src="/images/Pasted image 20251124004507.png" style="width:100%; height:auto; display:block; margin:auto;">

# Requerimientos

- A nivel de SP, habilitar IGP Backbone, y habilitar MPLS. Se sugiere el uso de interfaces loopbacks para generación de etiquetas entre los routers P y PE.
- Implementar MPLS VPN L2, entre sucursal ENCOR 1 y ENCOR 2. Realizar las configuraciones pertinentes.
- En sucursal ENCOR 1, habilitar servicio DHCP para entregar IP a equipos.
- En sucursal ENCOR 1, habilitar solución de Multilink.
- En sucursal ENCOR 1, debe habilitar EIGRP AS 10. No olvide autenticar sesiones.
- En sucursal ENCOR 2, habilitar servicio DHCP para entregar IP a equipos
- En sucursal ENCOR 2, habiltiar solución de Port-Channel, deshabilitando protocolo DTP.
- En sucursal ENCOR 2, habilitar mecanismos de seguridad de capa 2, y aplicando mecanismos de estabilización de STP, según sea necesario.
- En sucursal ENCOR 2, debe habilitar EIGRP AS 10. No olvide autenticar sesiones.
- Implementar solución de DMVPN entre Sucursal ENCOR 2 y Sucursales ENARSI 1 y ENARSI 2. Utilizar DMVPN de Fase 3. Luego aplicar mecanismo IPsec, con parámetros a elección.
- Debe existir conectividad completa en toda la topología.

# Desarrollo

## 1. Multilink PPP

<img alt="Captura de Implementación de DMVPN en una Red Corporativa: 1. Multilink PPP" width="380" height="213" loading="lazy" decoding="async" src="/images/Pasted image 20251124004803.png" style="width:100%; height:auto; display:block; margin:auto;">

**R1**

```bash
en
conf t
int multilink 4
ppp multilink
ppp multilink group 4
ip add 172.16.11.1 255.255.255.0
no shut
ex
int serial 1/0
no ip address
encapsulation ppp
ppp multilink
ppp multilink group 4
no shut
ex
int serial 1/1
no ip address
encapsulation ppp
ppp multilink
ppp multilink group 4
no shut
ex
```

**CE1**

```bash
en
conf t
int multilink 4
ppp multilink
ppp multilink group 4
ip add 172.16.11.2 255.255.255.0
no shut
ex
int serial 1/0
no ip address
encapsulation ppp
ppp multilink
ppp multilink group 4
no shut
ex
int serial 1/1
no ip address
encapsulation ppp
ppp multilink
ppp multilink group 4
no shut
ex
```

Para verificar que está todo correcto usamos el comando `show ppp all`, este comando nos debe mostrar las interfaces involucradas en el multilink, como también el multilink, junto a la ip del peer.

<img alt="Captura de Implementación de DMVPN en una Red Corporativa: CE1" width="581" height="107" loading="lazy" decoding="async" src="/images/Pasted image 20251124005423.png" style="width:100%; height:auto; display:block; margin:auto;">

## 2. Creación de servidor DHCP

**CE1**

```bash
ip dhcp excluded-address 172.16.10.1 172.16.10.10
ip dhcp pool ENCOR-1
network 172.16.10.0 255.255.255.0
default-router 172.16.10.1
dns-server 8.8.8.8
ex
```

## 3. Configuración de EIGRP

**R1**

```bash
en
conf t
router eigrp 10
network 172.16.10.0 0.0.0.255
network 172.16.11.0 0.0.0.255
passive-interface e0/3
ex
```

**CE1**

```bash
en
conf t
router eigrp 10
network 172.16.11.0 0.0.0.255
network 172.16.12.0 0.0.0.255
ex
```

## 4. Configuración IP-HELPER

**R1**

```bash
int e0/3
ip helper-address 172.16.11.2
ex
```

## 5. Configuración de enlaces Acceso y seguridad

**SWB**

```bash
en
conf t
vlan 22
ex
vtp mod transparent
int e0/3
sw mo acc
sw acc vlan 22
sw port-security
spanning-tree bpduguard enable
spanning-tree bpdufilter enable
spanning-tree portfast
no shut
ex
```

## 6. Creación de enlaces Troncales

**SWB**

```bash
int ran e0/1-2
sw tr encap dot1q
sw mo tr
sw tr all vlan 22
sw nonego
no shut
ex
```

**SWA**

```bash
en
conf t
vlan 22
ex
vtp mode transparent
int ran e0/1-2
sw tr encap dot1q
sw mo tr
sw tr all vlan 22
sw nonego
no shut
ex
int e0/0
sw tr encap dot1q
sw mo tr
sw tr all vlan 22
sw nonego
no shut
ex
```

## 7. Configuración etherchannel

**SWB**

```bash
int ran e0/1-2
channel-group 3 mode passive
ex
```

**SWA**

```bash
int ran e0/1-2
channel-group 3 mode active
ex
```

## 8. Configuración Router On Stick

**CE2**

```bash
en
conf t
int e0/0
no shut
ex
int e0/0.22
enc dot1q 22
ip add 172.16.22.2 255.255.255.0
ex
```

## 9. Creación de servidor DHCP

**CE2**

```bash
ip dhcp excluded-address 172.16.22.1 172.16.22.10
ip dhcp pool ENCOR-2
network 172.16.22.0 255.255.255.0
default-router 172.16.22.2
dns-server 8.8.8.8
ex
```

## 10. Configuración de EIGRP

**CE2**

```bash
router eigrp 10
network 172.16.22.0 0.0.0.255
network 172.16.12.0 0.0.0.255
passive-inter e0/0.22
ex
```

## 11. Configurar de loopback

Las loopbacks identifican los routers del proveedor y se anuncian en OSPF para asegurar conectividad LDP extremo a extremo.

**PE1**

```bash
en
conf t
int l0
ip add 1.1.1.1 255.255.255.255
no shut
ex
```

**P2**

```bash
en
conf t
int l0
ip add 2.2.2.2 255.255.255.255
no shut
ex
```

**PE2**

```bash
en
conf t
int l0
ip add 3.3.3.3 255.255.255.255
no shut
ex
```

## 12. Configuración OSPF

**PE1**

```bash
en
conf t
router ospf 1
router-id 1.1.1.1
network 1.1.1.1 0.0.0.0 area 0
passive-interface loopback 0
network 10.10.12.0 0.0.0.255 area 0
ex
```

**P2**

```bash
en
conf t
router ospf 1
router-id 2.2.2.2
network 2.2.2.2 0.0.0.0 area 0
passive-interface loopback 0
network 10.10.12.0 0.0.0.255 area 0
network 10.10.22.0 0.0.0.255 area 0
ex
```

**PE2**

```bash
en
conf t
router ospf 1
router-id 3.3.3.3
network 3.3.3.3 0.0.0.0 area 0
passive-interface loopback 0
network 10.10.22.0 0.0.0.255 area 0
ex
```

## 13. Configurar MPLS de forma automática

Habilitamos el MPLS, y *Configuramos el label*

**PE1**

```bash
en
conf t
ip cef
mpls ip
mpls ldp router-id loopback 0
mpls label range 100 199
router ospf 1
mpls ldp autoconfig
ex
```

**P2**

```bash
en
conf t
ip cef
mpls ip
mpls ldp router-id loopback 0
mpls label range 200 299
router ospf 1
mpls ldp autoconfig
ex
```

**PE2**

```bash
en
conf t
ip cef
mpls ip
mpls ldp router-id loopback 0
mpls label range 300 399
router ospf 1
mpls ldp autoconfig
ex
```

## 14. Configuración MPLS capa 2

**PE1**

```bash
en
conf t
int e0/2
xconnect 3.3.3.3 222 encapsulation mpls
end
```

**PE2**

```bash
en
conf t
int e0/2
xconnect 1.1.1.1 222 encapsulation mpls
end
```

## 15. Direccionamiento de los CE del pseudowire

**CE1**

```bash
en
conf t
int e0/2
ip add 172.16.12.1 255.255.255.0
no shut
ex
```

**CE2**

```bash
en
conf t
int e0/2
ip add 172.16.12.2 255.255.255.0
no shut
ex
```

## 16. Configuración de rutas estaticas

<img alt="Captura de Implementación de DMVPN en una Red Corporativa: 16. Configuración de rutas estaticas" width="695" height="756" loading="lazy" decoding="async" src="/images/Pasted image 20251124030853.png" style="width:100%; height:auto; display:block; margin:auto;">

**CE2**

```bash
ip route 218.50.0.0 255.255.255.252 209.50.0.2
ip route 219.50.0.0 255.255.255.252 209.50.0.2
```

**R2**

```bash
ip route 219.50.0.0 255.255.255.252 218.50.0.2
ip route 209.50.0.0 255.255.255.252 218.50.0.2
```

**R3**

```bash
ip route 218.50.0.0 255.255.255.252 219.50.0.1
ip route 209.50.0.0 255.255.255.252 219.50.0.1
```

**ISP**

```bash
ip route 0.0.0.0 0.0.0.0 218.50.0.1
ip route 0.0.0.0 0.0.0.0 219.50.0.2
ip route 0.0.0.0 0.0.0.0 209.50.0.1
```

## 17. Creación de tunel mGRE

<img alt="Captura de Implementación de DMVPN en una Red Corporativa: 17. Creación de tunel mGRE" width="720" height="810" loading="lazy" decoding="async" src="/images/Pasted image 20251124031958.png" style="width:100%; height:auto; display:block; margin:auto;">

La IP del tunnel aparece arriba en rojo: 172.16.100.0/29

**CE2**

```bash
en
conf t
int tunnel 0
ip mtu 1400
ip tcp adjust-mss 1360
ip add 172.16.100.1 255.255.255.248
tunnel source e0/1
tunnel mode gre multipoint
no shutdown
ex
```

**R2**

```bash
en
conf t
int tunnel 0
ip mtu 1400
ip tcp adjust-mss 1360
ip add 172.16.100.2 255.255.255.248
tunnel source e0/2
tunnel mode gre multipoint
no shutdown
ex
```

**R3**

```bash
en
conf t
int tunnel 0
ip mtu 1400
ip tcp adjust-mss 1360
ip add 172.16.100.3 255.255.255.248
tunnel source e0/0
tunnel mode gre multipoint
no shutdown
ex
```

## 18. Implementar protocolo NHRP

**CE2**

```bash
int tunnel 0
ip nhrp network-id 4
ip nhrp authentication LAB16
ip nhrp holdtime 60
ex
```

**R2**

```bash
int tunnel 0
ip nhrp network-id 4
ip nhrp authentication LAB16
ip nhrp holdtime 60
ex
```

**R3**

```bash
int tunnel 0
ip nhrp network-id 4
ip nhrp authentication LAB16
ip nhrp holdtime 60
ex
```

## 19. Configuración de HUB en NHRP

el Hub será el router `CE2`, para eso tenemos que poner el siguiente comando

**CE2**

```bash
int tunnel 0
ip nhrp map multicast dynamic
ex
```

## 20. Configuración de SPOKE en NHRP

Acá en el comando `ip nhrp map 172.16.100.1 209.50.0.1`, la primera IP es la IP de la interfaz tunnel del *HUB*, y la segunda IP es la interfaz real del *HUB*

El comando `ip nhrp nhs 172.16.100.1`, se especifica la IP del tunnel del *HUB*.

El comando `ip nhrp map multicast 209.50.0.1`, se especifica la IP real del *HUB*.

**R2**

```bash
int tunnel 0
ip nhrp map 172.16.100.1 209.50.0.1
ip nhrp nhs 172.16.100.1
ip nhrp map multicast 209.50.0.1
ex
```

**R3**

```bash
int tunnel 0
ip nhrp map 172.16.100.1 209.50.0.1
ip nhrp nhs 172.16.100.1
ip nhrp map multicast 209.50.0.1
ex
```

Para comprobar que todo se creó con éxito podemos utilizar el comando `show dmvpn`, y mostrará los peer del tunel

<img alt="Captura de Implementación de DMVPN en una Red Corporativa: R3" width="1008" height="262" loading="lazy" decoding="async" src="/images/Pasted image 20251124034557.png" style="width:100%; height:auto; display:block; margin:auto;">

## 21. Configuración EIGRP en Tunel

EIGRP anuncia el overlay. El hub desactiva split horizon para propagar entre spokes las rutas recibidas por Tunnel0. En fase 3 se conserva next-hop-self en el hub y NHRP redirect/shortcut habilita el camino directo.

En el hub debemos poner

```bash
int tunnel 0
no ip split-horizon eigrp 10
ex
```

**CE2**

```bash
en
conf t
router eigrp 10
network 172.16.100.1 0.0.0.0
ex
int tunnel 0
no ip split-horizon eigrp 10
ex
```

**R2**

```bash
en
conf t
router eigrp 10
network 172.16.100.2 0.0.0.0
network 172.16.23.0 0.0.0.255
passive-interface l0
ex
```

**R3**

```bash
en
conf t
router eigrp 10
network 172.16.100.3 0.0.0.0
network 172.16.33.0 0.0.0.255
passive-interface l0
ex
```

## 22. Sumarización EIGRP tunnel

Sumarizamos las rutas de SUCURSAL ENCOR 1 y 2, y la ruta MPLS VPN L2

<img alt="Captura de Implementación de DMVPN en una Red Corporativa: 22. Sumarización EIGRP tunnel" width="571" height="557" loading="lazy" decoding="async" src="/images/Pasted image 20251124040255.png" style="width:100%; height:auto; display:block; margin:auto;">

**HUB**

**CE2**

```bash
en
conf t
int tunnel 0
ip summary-address eigrp 10 172.16.0.0 255.255.224.0
ip nhrp redirect
ex
```

**SPOKE**

**R2**

```bash
en
conf t
int tunnel 0
ip nhrp shortcut
ex
```

**R3**

```bash
en
conf t
int tunnel 0
ip nhrp shortcut
ex
```

## 23. Configuración IPSEC

Esta configuración se hace en el HUB y en los SPOKE

**CE2**

```bash
en
conf t
crypto isakmp policy 1
encryption aes
authentication pre-share
hash sha
group 5
lifetime 86400
ex
```

**R2**

```bash
en
conf t
crypto isakmp policy 1
encryption aes
authentication pre-share
hash sha
group 5
lifetime 86400
ex
```

**R3**

```bash
en
conf t
crypto isakmp policy 1
encryption aes
authentication pre-share
hash sha
group 5
lifetime 86400
ex
```

en el comando `crypto isakmp key LAB16 address 0.0.0.0 0.0.0.0` se pone "0.0.0.0" porque es multiple, no tiene solo una IP

**CE2**

```bash
crypto isakmp key LAB16 address 0.0.0.0 0.0.0.0
crypto ipsec transform-set T esp-aes 256 esp-sha-hmac
mode transport
ex
crypto ipsec profile DMVPN
set transform-set T
ex
int tunnel 0
tunnel protection ipsec profile DMVPN
ex
```

**R2**

```bash
crypto isakmp key LAB16 address 0.0.0.0 0.0.0.0
crypto ipsec transform-set T esp-aes 256 esp-sha-hmac
mode transport
ex
crypto ipsec profile DMVPN
set transform-set T
ex
int tunnel 0
tunnel protection ipsec profile DMVPN
ex
```

**R3**

```bash
crypto isakmp key LAB16 address 0.0.0.0 0.0.0.0
crypto ipsec transform-set T esp-aes 256 esp-sha-hmac
mode transport
ex
crypto ipsec profile DMVPN
set transform-set T
ex
int tunnel 0
tunnel protection ipsec profile DMVPN
ex
```

Para verificar el IPSEC utilizar `show crypto isakmp sa`

<img alt="Captura de Implementación de DMVPN en una Red Corporativa: R3" width="986" height="218" loading="lazy" decoding="async" src="/images/Pasted image 20251124042134.png" style="width:100%; height:auto; display:block; margin:auto;">

## 24. Creación de llave EIGRP

Necesitamos agregar autenticación a todos los routers que corran el protocolo de EIGRP, por tanto primero crearemos la llave en los  routers

**R1**

```bash
en
conf t
key chain LLAVERO
key 1
key-string TSHOOT
ex
ex
```

**CE1**

```bash
en
conf t
key chain LLAVERO
key 1
key-string TSHOOT
ex
ex
```

**CE2**

```bash
en
conf t
key chain LLAVERO
key 1
key-string TSHOOT
ex
ex
```

**R2**

```bash
en
conf t
key chain LLAVERO
key 1
key-string TSHOOT
ex
ex
```

**R3**

```bash
en
conf t
key chain LLAVERO
key 1
key-string TSHOOT
ex
ex
```

## 25. Integrar LLAVE autenticación EIGRP

Ahora en todas las interfaces que corren el protocolo EIGRP debemos utilizar el mismo comando, *no colocar en interfaz pasivas.*

**R1**

```bash
int multilink 4
ip authentication mode eigrp 10 md5
ip authentication key-chain eigrp 10 LLAVERO
ex
```

**CE1**

```bash
int e0/2
ip authentication mode eigrp 10 md5
ip authentication key-chain eigrp 10 LLAVERO
ex
int multilink 4
ip authentication mode eigrp 10 md5
ip authentication key-chain eigrp 10 LLAVERO
ex
```

**CE2**

```bash
int e0/2
ip authentication mode eigrp 10 md5
ip authentication key-chain eigrp 10 LLAVERO
ex
int tunnel 0
ip authentication mode eigrp 10 md5
ip authentication key-chain eigrp 10 LLAVERO
ex
```

**R2**

```bash
int tunnel 0
ip authentication mode eigrp 10 md5
ip authentication key-chain eigrp 10 LLAVERO
ex
```

**R3**

```bash
int tunnel 0
ip authentication mode eigrp 10 md5
ip authentication key-chain eigrp 10 LLAVERO
ex
```

## Verificación

### Acceso y circuito MPLS

```bash
show ppp multilink
show ppp all
show etherchannel summary
show interfaces trunk
show ip dhcp binding
show ip ospf neighbor
show mpls ldp neighbor
show mpls forwarding-table
show mpls l2transport vc
```

### Underlay y overlay

Antes de probar el overlay, confirma que cada spoke puede alcanzar la NBMA del hub y del otro spoke.

```bash
show interfaces tunnel 0
show dmvpn
show ip nhrp
show ip eigrp neighbors
show ip route eigrp
```

El hub debe registrar ambos spokes. Genera tráfico entre `172.16.23.0/24` y `172.16.33.0/24` y revisa la aparición del mapeo directo NHRP.

### IPSec y autenticación

```bash
show crypto isakmp sa
show crypto ipsec sa
show key chain
```

Los contadores IPSec deben aumentar con tráfico protegido. Una vecindad EIGRP requiere que modo de autenticación, ID de clave y secreto coincidan en ambos extremos.

# Conclusión

DMVPN fase 3 permite incorporar spokes sin crear un túnel punto a punto por cada pareja. El éxito depende de la conectividad NBMA, del registro NHRP, de la convergencia EIGRP y de que IPSec proteja el tráfico GRE tanto hacia el hub como entre spokes.
