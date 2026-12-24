# NEON FANG

Run & gun de pelea en 2D para la Gentleman Game Jam. La Hollow Corp drenó la Chispa creativa de Fangea; tres luchadores van a recuperarla a golpes.

**Para jugar:** abre `dist/neon-fang.html` en el navegador. Es un solo archivo, sin instalación ni conexión.

## Controles

| Acción | 1 jugador | P1 co-op | P2 co-op | Mando |
| --- | --- | --- | --- | --- |
| Mover (mantén para correr) | Flechas o WASD | WASD | Flechas | Stick o cruceta |
| Saltar | Espacio | Espacio | Num 0 / O | A |
| Golpe | J / Z | F | Num 1 / J | X |
| Golpe fuerte | K / X | G | Num 2 / K | Y |
| Especial | L / C | H | Num 3 / L | B |
| Bloqueo | I / Shift | R | Num 4 / I | LB, RB |
| Fatality | U / V | T | Num 5 / U | LT, RT |

`Esc` o `P` pausa, `M` silencia, `F` en el título activa pantalla completa. En el móvil aparecen controles táctiles.

El nivel 1 empieza con un entrenamiento guiado: 12 lecciones con sus teclas, una demo de cada movimiento y un muñeco para practicar. `Tab`, Select en el mando o el menú de pausa lo omiten.

## Combos

- **Bloqueo + → →**: teletransporte detrás del rival. El golpe siguiente es crítico (daño doble).
- **Golpe x3**: combo que deja mareado al enemigo. Con **Fatality** lo rematas.
- La **Fatality** necesita la barra de energía llena y la gasta entera. También ejecuta a cualquier enemigo herido con menos de 20 de vida, y a los jefes con 8% o menos en su última fase.
- **↓ → + golpe**: técnica propia de cada luchador.
- **Golpe, golpe, fuerte**: cierra el combo con un mazazo.
- **Corriendo**: golpe embiste y sigue en combo; fuerte se desliza y eleva.
- **↑ + golpe y salto**: gancho y combo aéreo. **Fuerte en el aire**: picada con onda de choque.
- **↓ + golpe**: barrida.
- **Bloqueo justo antes del impacto**: parry, devuelve los proyectiles.

## Puntos fuertes

| Luchador | Pasiva | Fatality |
| --- | --- | --- |
| VOLT | Furia: +10% de daño tras una ejecución o 5 s sin recibir daño; la pierde al ser herido | Sobrecarga |
| RIN | Sifón: sus golpes dan el doble de energía | Colapso |
| BRUTA | Regeneración: recupera vida poco a poco | Rompetierra |

| Arma | A favor | En contra |
| --- | --- | --- |
| Katana | La más rápida; deja sangrando | Daño moderado |
| Lanza | El mayor alcance; pega fuerte con la punta | Mucho menos daño de cerca |
| Mazo | El doble de daño; destroza guardias | Lento y de poco alcance |

## Contenido

| | |
| --- | --- |
| Luchadores | VOLT (velocidad), RIN (doble salto y portales), BRUTA (fuerza y defensa) |
| Zonas | 20 niveles, cada uno con su mecánica: del 1 al 10 los escenarios base; del 11 al 20 vuelven de noche o en llamas, con meteoritos, emboscadas, viento, avalanchas y más |
| Enemigos | 12 tipos: terrestres, voladores, a distancia y vehículos |
| Jefes | 11 luchadores del tamaño de los héroes, con guardia, combos y tres habilidades propias. En la segunda mitad pelean en pareja, con escudo de energía o por relevos; el último tiene 3 fases |
| Ataques | Golpe, golpe fuerte, bloqueo, técnica (onda o portal a distancia), especial y fatality |
| Armas que se recogen | Katana, lanza y mazo. Se rompen con el uso |
| Potenciadores | Salud, energía, velocidad, escudo y vida extra |

## Desarrollo

Requiere Node 20.11 o posterior. No hay dependencias.

```sh
npm test       # reglas, jefes y un bot que termina el juego usando solo los controles
npm run build  # genera dist/neon-fang.html
npm start      # servidor local en http://localhost:8124
```

- `src/sim`: reglas del juego, sin DOM y deterministas con semilla.
- `src/gfx`: rasterizador de pixel art, esqueletos animados, escenarios y HUD.
- `src/core`: audio sintetizado, entrada y guardado local.
- `?level=5&hero=rin` en la URL empieza directamente en una zona.

Todo el arte, la música y los efectos se generan por código. No hay recursos de terceros.
