# OUT OF TOKENS

Run & gun retro para el navegador, hecho para la **Gentleman Game Jam: 10 niveles, 3 vidas**.

> Viernes, 17:58. Al desarrollador se le acaban los tokens en pleno deploy: `ERROR 402`. **El Facturador**
> acapara todos los créditos y encerró a las IA para que muevan sus máquinas de cobrar. Los agentes del Dev salen del
> monitor y cruzan diez planetas para recuperar los créditos y liberarlas.

## Jugar

- **Sin instalar nada:** abrí `dist/index.html` con doble clic.
- **Desarrollo:** `npm install`, `npm run dev` y entrá a `http://localhost:5173/`.
- **Generar el archivo único:** `npm run build`. **Pruebas:** `npm test`.

## Controles

| Acción | Solo | Co-op P1 | Co-op P2 | Joystick |
|---|---|---|---|---|
| Mover y apuntar (8 direcciones) | Flechas / WASD | WASD | Flechas | Stick / cruz |
| Disparar | Z / J | F | K / Num 1 | X / RT |
| Saltar | X / K / Espacio | G | L / Num 2 | A |
| Habilidad | C / L | H | I / Num 3 | B |
| Cambiar arma | V / Q | R | O / Num 0 | Y |
| Apuntar quieto | Shift | Shift izq. | Shift der. | LB / RB |
| Pausa / silencio | Esc o P / M | | | Start |

Abajo agacha; abajo + salto baja de una plataforma. En el celular aparecen controles táctiles.
En co-op con un solo joystick, el joystick maneja a P2.

## Qué trae

- **4 agentes:** Sir Prompt (dash invulnerable), Semi; (doble salto y corte que destruye balas), Monolito (escudo), Patch (dron).
- **6 armas:** convencional, múltiple, láser, lanzallamas, lanzacohetes y teledirigida. Las especiales gastan tokens.
- **Potenciadores:** velocidad, protección, vida extra, café y créditos (100 = una vida).
- **15 tipos de enemigos** y **10 jefes**, cada uno con sus propios ataques. El Facturador tiene cuatro fases.
- **10 mascotas para rescatar:** cada jefe tiene una IA prisionera. Al vencerlo la liberás, queda guardada y te acompaña.
  Se elige en la **pausa**, en el panel de la izquierda. Son cosméticas: parodias originales, sin relación con las marcas.
- **Viajes espaciales jugables** entre planetas, con historia por radio.
- Tres dificultades, checkpoints, pausa, ranking local, co-op, joystick y táctil.

| # | Planeta | Mecánica | Jefe |
|---|---|---|---|
| 1 | Selva de los Merge | Combate básico | Hidra de Suscripciones |
| 2 | Legacy City | Francotiradores en ventanas | Cobro-Copter |
| 3 | Cavernas del Stack | Plataformas móviles, oscuridad | Torre de Recargos |
| 4 | Base Firewall | Láseres, minas y torretas | Muro de Pago |
| 5 | Dunas del Data Lake | Vehículos y viento | Tragatokens (come créditos) |
| 6 | Monte Freeze | Hielo y bolas de nieve | Cuenta Congelada |
| 7 | Fábrica CI/CD | Cintas y prensas | La Facturadora |
| 8 | Laboratorio Regex | Mutantes que se dividen, ácido | La Deuda (se divide en cuotas) |
| 9 | Nave Overclock | Gravedad reducida | El Ojo del Consumo (mide tus disparos) |
| 10 | Banco Central de Tokens | Todo junto | El Facturador |

## Cómo está hecho

Canvas 2D y WebAudio, sin dependencias en ejecución. No hay imágenes ni audios externos: los sprites salen de un
"escultor de píxeles" (`src/gfx/sculpt.js`), los fondos se pintan por código y la música es una partitura propia
(`src/core/songs.js`) tocada por un sintetizador.

```
src/sim      reglas del juego, sin DOM: física, niveles, enemigos, jefes
src/gfx      sprites, escenarios, efectos y render
src/scenes   menús, historia, viaje, partida
src/core     entrada, audio, guardado
test         reglas, guardado, audio, entrada y un bot que recorre los 10 niveles
```

Como la simulación no depende del navegador, los tests la juegan de verdad: un bot recorre cada nivel hasta el jefe
con dos personajes y derrota a los diez jefes con el arma básica.

Atajos para probar en desarrollo: `?level=5`, `?level=5&boss`, `?level=5&hero=1`, `?level=5&hero=0,1` (co-op).
