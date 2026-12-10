+++
draft = false
title = "Configuración de MPLS VPN de Capa 2"
date = 2026-11-23T12:00:00Z
description = "Pseudowires Ethernet sobre MPLS con xconnect, dos clientes aislados y routing CE a CE mediante RIPv2 y EIGRP."
weight = 14
tags = []
categories = []
slug = ""
authors = []
externalLink = ""
series = []
+++
---
- Tags: #MPLS #L2VPN #Pseudowire #LDP #EIGRP #RIPv2

---

# Introducción

Una **MPLS L2VPN** extiende un servicio de capa 2 entre sucursales sin exigir al proveedor que participe en el routing del cliente. Los routers PE encapsulan las tramas en un pseudowire y el backbone las transporta con etiquetas MPLS.

El backbone PE1–P2–P3–PE4 parte con direccionamiento y OSPF funcionales. Sobre él se crean dos pseudowires independientes:

| Servicio | Clientes | VC ID | Red entre CE | Routing |
|---|---|---|---|---|
| Cliente B | CE6 y CE8 | 222 | `172.16.68.0/24` | RIPv2 |
| Cliente A | CE5 y CE7 | 888 | `192.168.57.0/24` | EIGRP AS 1 |

El VC ID debe coincidir en ambos extremos del mismo servicio. Cada PE apunta a la loopback del PE remoto, no a la dirección del cliente.

# Topología

<img alt="Captura de Configuración de MPLS VPN de Capa 2: Topología" width="1736" height="581" decoding="async" src="/images/Pasted image 20251123191310.png" style="width:100%; height:auto; display:block; margin:auto;">

# Requerimientos

- Habilitar backbone MPLS, para que los routers puedan generar las etiquetas necesarias.
- En los clientes, habilitar el segmento IP correspondiente.
- En los routers PE habilitar configuración de MPLS VPN L2 según instrucciones del docente.
- Comprobar funcionamiento y conectividad entre sucursales. Habilitar protocolos de enrutamiento propuesto.
- Verificar etiquetado a nivel de backbone MPLS.

# Desarrollo

## 1. MPLS y LDP en el backbone

Habilitamos el MPLS

**PE1**

```bash
en
conf t
ip cef
mpls ip
mpls ldp router-id loopback 0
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
router ospf 1
mpls ldp autoconfig
ex
```

**P3**

```bash
en
conf t
ip cef
mpls ip
mpls ldp router-id loopback 0
router ospf 1
mpls ldp autoconfig
ex
```

**PE4**

```bash
en
conf t
ip cef
mpls ip
mpls ldp router-id loopback 0
router ospf 1
mpls ldp autoconfig
ex
```

La tabla de reenvío se inspecciona con `show mpls forwarding-table`; las vecindades LDP con `show mpls ldp neighbor`.

## 2. Configuración MPLS capa 2

Para realizar la configuración de MPLS capa 2, debemos configurar los routers bordes del backbone, es decir, los PE.

En este caso, los routers a configurar son: `PE1` y el `PE4`.

<img alt="Captura de Configuración de MPLS VPN de Capa 2: 2. Configuración MPLS capa 2" width="1034" height="237" loading="lazy" decoding="async" src="/images/Pasted image 20251123193157.png" style="width:100%; height:auto; display:block; margin:auto;">

Se configura las interfaces que están conectadas al cliente, en este caso configuraremos al cliente-B, con los comandos:

```bash
no ip address
xconnect 4.4.4.4 222 encapsulation mpls
no shutdown
```

*4.4.4.4* es la ip de la loopback, y su router-id. En cuanto al *222*, es un valor de identificador, el valor debe ser el mismo para el mismo cliente en diferentes sucursales.

**PE1**

```bash
en
conf t
int e0/2
no ip address
xconnect 4.4.4.4 222 encapsulation mpls
no shutdown
end
```

Ahora realizamos el mismo paso para `PE4` con la interfaces del cliente-B

**PE4**

```bash
en
conf t
int e0/2
no ip address
xconnect 1.1.1.1 222 encapsulation mpls
no shutdown
end
```

El pseudowire ofrece transporte Ethernet. Después de asignar direcciones a los CE, se puede validar conectividad con ping entre sus IP y comprobar el servicio con `show mpls l2transport vc` en los PE.

**CE6**

```bash
show cdp neighbors
```

El resultado muestra que `CE6` puede ver a `CE8`

<img alt="Captura de Configuración de MPLS VPN de Capa 2: CE6" width="620" height="151" loading="lazy" decoding="async" src="/images/Pasted image 20251123194227.png" style="width:100%; height:auto; display:block; margin:auto;">

## 3. Configuración interfaz Cliente MPLS capa 2

Ahora configuraremos las interfaces de los clientes

<img alt="Captura de Configuración de MPLS VPN de Capa 2: 3. Configuración interfaz Cliente MPLS capa 2" width="1692" height="318" loading="lazy" decoding="async" src="/images/Pasted image 20251123194401.png" style="width:100%; height:auto; display:block; margin:auto;">

**CE6**

```bash
en
conf t
int e0/2
ip add 172.16.68.6 255.255.255.0
no shut
ex
```

**CE8**

```bash
en
conf t
int e0/2
ip add 172.16.68.8 255.255.255.0
no shut
ex
```

## 4. Configuración protocolo IGP en MPLS capa 2

Ahora configuraremos el protocolo de enrutamiento, en este caso es RIPv2

<img alt="Captura de Configuración de MPLS VPN de Capa 2: 4. Configuración protocolo IGP en MPLS capa 2" width="402" height="300" loading="lazy" decoding="async" src="/images/Pasted image 20251123194601.png" style="width:100%; height:auto; display:block; margin:auto;">

**CE6**

```bash
en
conf t
router rip
version 2
no auto-summary
network 172.16.0.0
ex
```

<img alt="Captura de Configuración de MPLS VPN de Capa 2: CE6" width="512" height="262" loading="lazy" decoding="async" src="/images/Pasted image 20251123194652.png" style="width:100%; height:auto; display:block; margin:auto;">

**CE8**

```bash
en
conf t
router rip
version 2
no auto-summary
network 172.16.0.0
ex
```

En cada CE, `show ip route` permite comprobar las redes aprendidas de la sucursal remota.

## 5. Configuración MPLS capa 2 total

Habilitamos el mpls capa 2 en las interfaces del cliente, pero en los router PE

**PE1**

```bash
en
conf t
int e0/1
no ip address
xconnect 4.4.4.4 888 encapsulation mpls
no shutdown
end
```

**PE4**

```bash
en
conf t
int e0/1
no ip address
xconnect 1.1.1.1 888 encapsulation mpls
no shutdown
end
```

Configuramos las interfaces de los clientes, declarando la ruta VPN por el protocolo IGP, en este caso EIGRP

**CE5**

```bash
en
conf t
int e0/1
ip add 192.168.57.5 255.255.255.0
no shut
ex
router eigrp 1
no auto-summary
network 192.168.50.1 0.0.0.0
network 192.168.57.0 0.0.0.255
ex
```

**CE7**

```bash
en
conf t
int e0/1
ip add 192.168.57.7 255.255.255.0
no shut
ex
router eigrp 1
no auto-summary
network 192.168.70.1 0.0.0.0
network 192.168.57.0 0.0.0.255
ex
```

## Verificación

### Backbone y pseudowires

```bash
show ip ospf neighbor
show mpls ldp neighbor
show mpls forwarding-table
show mpls l2transport vc
show mpls l2transport vc detail
```

Los VC 222 y 888 deben estar `UP` en ambos PE. La loopback del PE remoto debe ser alcanzable y tener transporte MPLS.

### Routing de clientes

En CE6 y CE8:

```bash
show ip protocols
show ip route rip
ping 172.16.68.8
```

En CE5 y CE7:

```bash
show ip eigrp neighbors
show ip route eigrp
ping 192.168.57.7
```

Los pings se originan en los CE una vez configuradas sus IP. `show cdp neighbors` puede aportar una comprobación adicional de adyacencia si el servicio y la plataforma transportan esas tramas, pero el estado del pseudowire se valida en los PE.

# Conclusión

El proveedor ofrece un circuito virtual de capa 2, mientras cada cliente conserva su protocolo IGP. La prueba completa combina estado LDP, estado del VC, conectividad IP entre CE y aprendizaje de las redes remotas.
