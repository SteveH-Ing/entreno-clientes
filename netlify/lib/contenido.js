/* Contenido del programa: rutinas y técnica de cada ejercicio.
   Se copia a Firestore (contenido/programa) la primera vez que alguien crea su cuenta,
   y desde el panel de administrador con "Actualizar contenido".
   Para cambiar una rutina, editá este archivo, subí el cambio y tocá "Actualizar contenido". */

module.exports = {
  "version": 1,
  "rutinas": {
    "a": {
      "titulo": "Rutina A · Empuje + pierna",
      "duracion": "45 min",
      "boton": "Empezar rutina guiada",
      "items": [
        {
          "ex": "movilidad",
          "name": "Movilidad general",
          "note": "Círculos de hombro, cadera y tobillo",
          "sets": "5 min",
          "tipo": "warm",
          "n": 1
        },
        {
          "ex": "sentadilla",
          "name": "Sentadilla goblet",
          "note": "Pesa pegada al pecho. Sin peso: más lento",
          "sets": "3 × 10",
          "n": 3
        },
        {
          "ex": "flexiones",
          "name": "Flexiones",
          "note": "Inclinadas en mesa o pared si hace falta",
          "sets": "3 × 8–12",
          "n": 3
        },
        {
          "ex": "press",
          "name": "Press de hombro con pesas",
          "note": "Sentados o de pie, sin arquear la espalda",
          "sets": "3 × 10",
          "n": 3
        },
        {
          "ex": "zancada",
          "name": "Zancada inversa",
          "note": "Paso hacia atrás, controlada, sin rebote",
          "sets": "2 × 10",
          "n": 2,
          "small": "por pierna"
        },
        {
          "ex": "plancha",
          "name": "Plancha",
          "note": "Cadera alineada, respirando normal",
          "sets": "3 × 20–30 s",
          "n": 3,
          "rest": 45
        },
        {
          "ex": "enfriamiento",
          "name": "Enfriamiento",
          "note": "4 estiramientos suaves antes de la ducha",
          "sets": "3 min",
          "tipo": "end",
          "n": 1
        }
      ]
    },
    "b": {
      "titulo": "Rutina B · Tracción + core",
      "duracion": "45 min",
      "boton": "Empezar rutina guiada",
      "items": [
        {
          "ex": "movilidad",
          "name": "Movilidad general",
          "note": "Hombro, cadera, tobillo",
          "sets": "5 min",
          "tipo": "warm",
          "n": 1
        },
        {
          "ex": "remo",
          "name": "Remo con pesas",
          "note": "Apoyo en silla, cada brazo, sin tirón",
          "sets": "3 × 12",
          "n": 3
        },
        {
          "ex": "rumano",
          "name": "Peso muerto rumano",
          "note": "Técnica antes que peso",
          "sets": "3 × 12",
          "n": 3
        },
        {
          "ex": "puente",
          "name": "Puente de glúteo",
          "note": "Pausa de 1 s arriba",
          "sets": "3 × 15",
          "n": 3
        },
        {
          "ex": "birddog",
          "name": "Bird dog",
          "note": "Brazo y pierna contrarios, lento",
          "sets": "3 × 8",
          "n": 3,
          "rest": 45,
          "small": "por lado"
        },
        {
          "ex": "deadbug",
          "name": "Dead bug",
          "note": "Espalda baja pegada al suelo",
          "sets": "3 × 8",
          "n": 3,
          "rest": 45,
          "small": "por lado"
        },
        {
          "ex": "enfriamiento",
          "name": "Enfriamiento",
          "note": "4 estiramientos suaves antes de la ducha",
          "sets": "3 min",
          "tipo": "end",
          "n": 1
        }
      ]
    },
    "c": {
      "titulo": "Rutina C · Cuerpo completo",
      "duracion": "45 min",
      "boton": "Empezar rutina guiada",
      "items": [
        {
          "ex": "movilidad",
          "name": "Movilidad general",
          "note": "Hombro, cadera, tobillo",
          "sets": "5 min",
          "tipo": "warm",
          "n": 1
        },
        {
          "ex": "sentadilla",
          "name": "Sentadilla goblet",
          "note": "Pesa pegada al pecho",
          "sets": "3 × 12",
          "n": 3,
          "circ": "12 reps"
        },
        {
          "ex": "remo",
          "name": "Remo con pesas",
          "note": "Apoyo en silla, cada brazo",
          "sets": "3 × 12",
          "n": 3,
          "circ": "12 reps cada brazo"
        },
        {
          "ex": "flexiones",
          "name": "Flexiones",
          "note": "Paren 2 reps antes del fallo",
          "sets": "3 × máx",
          "n": 3,
          "small": "cómodo",
          "circ": "máximo cómodo"
        },
        {
          "ex": "zancada",
          "name": "Zancada inversa o búlgara",
          "note": "Búlgara: pie de atrás sobre una silla",
          "sets": "2 × 12",
          "n": 2,
          "small": "por pierna",
          "circ": "12 por pierna"
        },
        {
          "ex": "lateral",
          "name": "Plancha lateral",
          "note": "Cadera arriba, cuerpo en línea",
          "sets": "2 × 15 s",
          "n": 2,
          "rest": 30,
          "small": "por lado",
          "circ": "15 s por lado"
        },
        {
          "ex": "escaleras",
          "name": "Escaleras o marcha rápida",
          "note": "Cardio suave para cerrar",
          "sets": "10 min",
          "tipo": "end",
          "n": 1
        },
        {
          "ex": "enfriamiento",
          "name": "Enfriamiento",
          "note": "4 estiramientos suaves antes de la ducha",
          "sets": "3 min",
          "tipo": "end",
          "n": 1
        }
      ]
    },
    "min": {
      "titulo": "Modo Mínimo",
      "duracion": "20 min",
      "boton": "Empezar Modo Mínimo",
      "intro": "Para noches de agotamiento o semanas pesadas de trabajo. El objetivo no es progresar: es no romper la cadena. Cuenta como sesión hecha.",
      "hint": "Circuito: 3 rondas de los 3 ejercicios, 30 s entre ejercicios y 60 s entre rondas.",
      "pie": "Semanas de trabajo pesado: 2 sesiones de Modo Mínimo y dormir es la prioridad número uno, antes que el ejercicio.",
      "items": [
        {
          "ex": "movilidad",
          "name": "Movilidad general",
          "note": "Versión corta",
          "sets": "3 min",
          "tipo": "warm",
          "n": 1
        },
        {
          "ex": "sentadilla",
          "name": "Sentadilla goblet",
          "note": "",
          "sets": "3 × 12",
          "n": 3,
          "small": "rondas",
          "circ": "12 reps"
        },
        {
          "ex": "flexiones",
          "name": "Flexiones",
          "note": "Inclinadas si están muy cansados",
          "sets": "3 × 8–12",
          "n": 3,
          "small": "rondas",
          "circ": "8–12 reps"
        },
        {
          "ex": "remo",
          "name": "Remo con pesas",
          "note": "Cada brazo",
          "sets": "3 × 12",
          "n": 3,
          "small": "rondas",
          "circ": "12 reps cada brazo"
        },
        {
          "ex": "enfriamiento",
          "name": "Enfriamiento",
          "note": "Si hay tiempo",
          "sets": "3 min",
          "tipo": "end",
          "n": 1
        }
      ]
    }
  },
  "dia4": {
    "titulo": "Día 4 · Sesión larga",
    "duracion": "60–75 min",
    "boton": "Empezar circuito en casa",
    "opciones": [
      {
        "t": "Si hace buen tiempo · Parque cercano",
        "p": "40–50 min de caminata rápida + 15 min de circuito con aparatos o peso corporal. Al volver, toquen \"Marcar como hecha\"."
      },
      {
        "t": "Plan B en casa · Circuito C",
        "p": "Los ejercicios de la rutina C en circuito: 4 rondas seguidas, 30 s de descanso entre ejercicios, más escaleras y enfriamiento. Unos 45 min. El botón \"Empezar circuito en casa\" los guía."
      },
      {
        "t": "Plan B con escaleras",
        "p": "20 min subiendo y bajando a ritmo controlado + 20 min de core y glúteo (puente, bird dog, dead bug, plancha)."
      },
      {
        "t": "Plan B techado",
        "p": "Caminata continua de 45–60 min en un centro comercial techado. Sin entrar a tiendas ni al área de comida."
      }
    ]
  },
  "ejercicios": {
    "movilidad": {
      "q": "calentamiento movilidad articular en casa 5 minutos",
      "how": [
        "Círculos de hombro: 10 hacia adelante y 10 hacia atrás.",
        "Círculos de cadera: 10 por lado, manos en la cintura.",
        "Círculos de tobillo: 10 por pie, con apoyo en la pared si hace falta.",
        "Gato-vaca en cuatro puntos: 8 repeticiones lentas.",
        "10 sentadillas sin peso, lentas, para terminar."
      ],
      "errs": [
        "Hacerlo rápido o con rebotes.",
        "Saltárselo por falta de tiempo."
      ],
      "easy": [
        "Si solo hay 3 min: círculos de hombro y sentadillas lentas."
      ],
      "hard": [
        "Agregar 10 zancadas inversas sin peso."
      ]
    },
    "sentadilla": {
      "q": "sentadilla goblet mancuerna técnica correcta",
      "how": [
        "Pies al ancho de hombros, puntas un poco hacia afuera.",
        "Sostengan la pesa vertical, pegada al pecho, con los codos apuntando al suelo.",
        "Bajen llevando la cadera hacia atrás y abajo, como para sentarse.",
        "Las rodillas siguen la dirección de las puntas de los pies.",
        "Bajen hasta que los muslos queden paralelos al suelo o hasta donde la espalda siga recta.",
        "Suban empujando el suelo con todo el pie."
      ],
      "errs": [
        "Talones que se despegan del suelo.",
        "Rodillas que se van hacia adentro.",
        "Espalda que se redondea al bajar."
      ],
      "easy": [
        "Sentadilla a una silla: tocar el asiento y subir.",
        "Sin peso, con los brazos al frente."
      ],
      "hard": [
        "Bajar en 3 segundos.",
        "Pausa de 2 s abajo.",
        "Más peso (en semanas 9–12)."
      ]
    },
    "flexiones": {
      "q": "flexiones de pecho técnica correcta principiantes",
      "how": [
        "Manos en el suelo un poco más abiertas que los hombros.",
        "Cuerpo en línea recta de la cabeza a los talones; aprieten abdomen y glúteos.",
        "Bajen con los codos a unos 45° del cuerpo, no abiertos en forma de T.",
        "Bajen hasta que el pecho quede a un puño del suelo.",
        "Empujen el suelo para subir, exhalando."
      ],
      "errs": [
        "Cadera caída o muy levantada.",
        "Codos abiertos hacia los lados.",
        "Hacer medio movimiento."
      ],
      "easy": [
        "En la pared, de pie.",
        "Inclinadas, con las manos en una mesa o silla firme.",
        "Con las rodillas apoyadas."
      ],
      "hard": [
        "Bajar en 3 segundos.",
        "Pausa abajo de 1 s.",
        "Pies elevados sobre una silla."
      ]
    },
    "press": {
      "q": "press de hombro con mancuernas técnica correcta",
      "how": [
        "Sentados en una silla con respaldo, o de pie con pies al ancho de cadera.",
        "Pesas a la altura de los hombros, palmas al frente o mirándose entre sí.",
        "Aprieten abdomen y glúteos antes de empujar.",
        "Empujen hacia arriba hasta casi estirar los brazos, exhalando.",
        "Bajen controlado hasta la altura de los hombros."
      ],
      "errs": [
        "Arquear la espalda baja para subir el peso.",
        "Subir los hombros hacia las orejas.",
        "Dejar caer las pesas al bajar."
      ],
      "easy": [
        "Sentados con respaldo.",
        "Un brazo a la vez.",
        "Menos peso."
      ],
      "hard": [
        "De pie.",
        "Alternando brazos con pausa arriba.",
        "Más peso (en semanas 9–12)."
      ]
    },
    "zancada": {
      "q": "zancada inversa y sentadilla búlgara técnica correcta",
      "how": [
        "De pie, pies al ancho de cadera; pesas a los lados si las usan.",
        "Den un paso largo hacia atrás.",
        "Bajen hasta que ambas rodillas queden cerca de 90°; la de atrás casi toca el suelo.",
        "Torso recto, rodilla de adelante sobre el tobillo.",
        "Vuelvan empujando con el talón de la pierna de adelante.",
        "Búlgara: el pie de atrás apoyado en el asiento de una silla; el de adelante lejos de la silla; bajen en línea recta."
      ],
      "errs": [
        "Rodilla de adelante que se va hacia adentro.",
        "Paso demasiado corto.",
        "Inclinar el torso hacia adelante."
      ],
      "easy": [
        "Apoyar una mano en la pared o en una silla.",
        "Bajar menos."
      ],
      "hard": [
        "Con pesas.",
        "Pasar a sentadilla búlgara.",
        "Bajar en 3 segundos."
      ]
    },
    "plancha": {
      "q": "plancha abdominal técnica correcta",
      "how": [
        "Antebrazos en el suelo, codos justo debajo de los hombros.",
        "Piernas estiradas, apoyo en las puntas de los pies.",
        "Cuerpo en línea recta de la cabeza a los talones.",
        "Aprieten abdomen y glúteos, como si fueran a recibir un golpe en el estómago.",
        "Respiren normal y miren al suelo."
      ],
      "errs": [
        "Cadera caída (carga la espalda baja).",
        "Cadera muy alta, en forma de montaña.",
        "Aguantar la respiración."
      ],
      "easy": [
        "Con las rodillas apoyadas.",
        "Inclinada, con los antebrazos en una silla o mesa."
      ],
      "hard": [
        "Más tiempo (hasta 45 s).",
        "Levantar un pie alternando cada 2 s.",
        "Plancha alta tocándose el hombro contrario."
      ]
    },
    "remo": {
      "q": "remo con mancuerna a una mano apoyado en banco técnica",
      "how": [
        "Apoyen la mano y la rodilla del mismo lado sobre una silla.",
        "Espalda plana, casi paralela al suelo.",
        "La pesa cuelga con el brazo estirado.",
        "Jalen el codo hacia la cadera, pegado al cuerpo, exhalando.",
        "Pausa de 1 s arriba y bajen despacio. Terminen un brazo y cambien."
      ],
      "errs": [
        "Girar el torso para subir la pesa.",
        "Subir el hombro hacia la oreja.",
        "Espalda redondeada."
      ],
      "easy": [
        "Menos peso.",
        "De pie, con una mano apoyada en la pared."
      ],
      "hard": [
        "Pausa de 2 s arriba.",
        "Bajar en 3 segundos.",
        "Más peso (en semanas 9–12)."
      ]
    },
    "rumano": {
      "q": "peso muerto rumano con mancuernas técnica correcta",
      "how": [
        "De pie, pies al ancho de cadera, pesas frente a los muslos.",
        "Rodillas un poco flexionadas y fijas durante todo el movimiento.",
        "Lleven la cadera hacia atrás, como si cerraran una puerta con los glúteos.",
        "Las pesas bajan rozando las piernas, con la espalda recta.",
        "Bajen hasta sentir estiramiento detrás del muslo (más o menos a media espinilla).",
        "Suban apretando los glúteos."
      ],
      "errs": [
        "Redondear la espalda.",
        "Doblar las rodillas como en una sentadilla.",
        "Pesas lejos del cuerpo."
      ],
      "easy": [
        "Sin peso, con un palo de escoba en la espalda tocando cabeza, espalda alta y cadera.",
        "Bajar menos."
      ],
      "hard": [
        "Más peso (en semanas 9–12).",
        "A una pierna, con una mano apoyada en la pared."
      ]
    },
    "puente": {
      "q": "puente de glúteo técnica correcta",
      "how": [
        "Boca arriba, rodillas dobladas, pies al ancho de cadera y cerca de los glúteos.",
        "Brazos a los lados, palmas al suelo.",
        "Empujen con los talones y suban la cadera hasta alinear rodillas, cadera y hombros.",
        "Aprieten los glúteos 1 s arriba.",
        "Bajen despacio."
      ],
      "errs": [
        "Arquear la espalda baja en lugar de usar el glúteo.",
        "Empujar con las puntas de los pies.",
        "Pies muy lejos del cuerpo."
      ],
      "easy": [
        "Subir menos."
      ],
      "hard": [
        "Una pesa sobre la cadera.",
        "A una pierna.",
        "Espalda apoyada en el sofá (hip thrust)."
      ]
    },
    "birddog": {
      "q": "bird dog ejercicio técnica correcta",
      "how": [
        "En cuatro puntos: manos bajo los hombros, rodillas bajo la cadera.",
        "Espalda plana, como una mesa donde no se caería un vaso.",
        "Estiren a la vez el brazo derecho y la pierna izquierda hasta la línea del cuerpo.",
        "Pausa de 2 s y vuelvan despacio.",
        "Alternen con el otro lado."
      ],
      "errs": [
        "Girar la cadera al levantar la pierna.",
        "Arquear la espalda.",
        "Hacerlo rápido."
      ],
      "easy": [
        "Solo el brazo, o solo la pierna."
      ],
      "hard": [
        "Pausa de 5 s.",
        "Tocar codo con rodilla por debajo del cuerpo antes de estirar."
      ]
    },
    "deadbug": {
      "q": "dead bug ejercicio abdominal técnica correcta",
      "how": [
        "Boca arriba, brazos estirados hacia el techo.",
        "Rodillas dobladas a 90°, justo encima de la cadera.",
        "Peguen la espalda baja al suelo y manténganla ahí todo el tiempo.",
        "Bajen el brazo derecho hacia atrás y estiren la pierna izquierda hacia el suelo, sin tocarlo, exhalando.",
        "Vuelvan al centro y alternen."
      ],
      "errs": [
        "La espalda baja se despega del suelo.",
        "Hacerlo rápido.",
        "Aguantar la respiración."
      ],
      "easy": [
        "Solo piernas, tocando el suelo con el talón.",
        "Estirar menos la pierna."
      ],
      "hard": [
        "Estirar más lento (3 s).",
        "Sostener una pesa ligera con las manos."
      ]
    },
    "lateral": {
      "q": "plancha lateral técnica correcta",
      "how": [
        "De lado, con el codo justo debajo del hombro y el antebrazo en el suelo.",
        "Piernas estiradas, un pie encima del otro.",
        "Suban la cadera hasta que el cuerpo quede en línea recta de la cabeza a los pies.",
        "Mano libre en la cintura o hacia el techo.",
        "Aguanten respirando normal; repitan del otro lado."
      ],
      "errs": [
        "Cadera que cae hacia el suelo.",
        "Hombro subido hacia la oreja.",
        "Cuerpo girado hacia el suelo."
      ],
      "easy": [
        "Con las rodillas dobladas y apoyadas."
      ],
      "hard": [
        "Más tiempo (hasta 30 s).",
        "Levantar la pierna de arriba."
      ]
    },
    "escaleras": {
      "q": "subir escaleras como ejercicio técnica",
      "how": [
        "Escaleras: suban pisando con todo el pie, no solo la punta.",
        "Usen el pasamanos si hace falta.",
        "Bajen despacio; es cuando más trabaja la rodilla.",
        "Ritmo: que puedan hablar con frases cortas.",
        "Marcha en el sitio: rodillas a la altura de la cadera y braceo activo."
      ],
      "errs": [
        "Bajar rápido o saltando escalones.",
        "Inclinarse mucho hacia adelante."
      ],
      "easy": [
        "Ritmo lento, un escalón a la vez."
      ],
      "hard": [
        "Más rápido al subir.",
        "Más minutos."
      ]
    },
    "enfriamiento": {
      "q": "estiramientos después de entrenar 3 minutos",
      "how": [
        "Pecho en la pared: brazo apoyado a la altura del hombro, giren el cuerpo hacia el lado contrario. 30 s por lado.",
        "Cuádriceps de pie: tomen el pie por detrás y acérquenlo al glúteo, rodillas juntas. 30 s por lado.",
        "Parte de atrás del muslo: talón sobre una silla, pierna estirada, inclinen el torso con la espalda recta. 30 s por lado.",
        "Postura del niño: de rodillas, glúteos a los talones, brazos estirados al frente. 30 s respirando lento."
      ],
      "errs": [
        "Rebotar en el estiramiento.",
        "Estirar hasta sentir dolor; debe ser una tensión suave."
      ],
      "easy": [
        "Si no hay tiempo: solo pecho y muslos."
      ],
      "hard": [
        "Mantener 45 s cada uno."
      ]
    }
  }
};
