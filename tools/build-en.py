#!/usr/bin/env python3
"""Genera en/index.html a partir de index.html.

Uso: python3 tools/build-en.py   (cada vez que cambie index.html)

Cada texto visible de la portada tiene su traducción en T. Si aparece un texto que no está en T,
el generador se detiene y lo dice: así la versión en inglés nunca sale con pedazos en español.
"""
import json, pathlib, re, sys, html
from urllib.parse import quote, unquote

RAIZ = pathlib.Path(__file__).resolve().parent.parent
src = (RAIZ / "index.html").read_text(encoding="utf-8")

# Textos que son iguales en los dos idiomas
IGUAL = {"Ronin Studio", "RONIN", "STUDIO", "Orka Oleo Group", "IMC Design", "Kanri", "Kata", "Vértice", "Dojo", "Aló", "Medelia",
         "Atelia", "ServiRest", "Mono Atelier", "Genba", "Lana", "Dogma", "Andén", "WhatsApp", "LinkedIn", "Instagram", "Legal", "Cookies",
         "project@roninstudio.com.mx", "Julio César Ibarra", "© 2026 Ronin Studio", "Ciudad Juárez, Chihuahua, México",
         "01 Kanri", "02 Kata", "03 Vértice", "04 Dojo", "05 Aló", "06 Medelia", "07 Atelia"}

T = {
"Ronin Studio | Software para su negocio en Ciudad Juárez": "Ronin Studio | Software for your business in Ciudad Juárez and El Paso",
"Estudio de software en Ciudad Juárez. Plataformas para talleres, restaurantes, colegios, clínicas y gimnasios, y herramientas a la medida de su proceso.": "Software studio in Ciudad Juárez. Platforms for shops, restaurants, schools, clinics and gyms, and custom tools built around your process.",
"Ronin Studio · Software hecho para su operación. Más control de su negocio.": "Ronin Studio · Software built for your operation. More control of your business.",
"Plataformas listas para su giro y herramientas a la medida de su proceso.": "Ready platforms for your industry and custom tools for your process.",
"Agendar diagnóstico": "Book a diagnostic", "Ronin Studio, inicio": "Ronin Studio, home", "Principal": "Main",
"Método": "Method", "Casos": "Cases", "Productos": "Products", "A la medida": "Custom", "Preguntas": "Questions",
"Menú": "Menu", "Cerrar": "Close", "Más plataformas": "More platforms",
"Software hecho para su operación.": "Software built for your operation.", "Más control de su negocio.": "More control of your business.",
"Cotizaciones, cobros, inventario y avisos en orden, para que usted sepa cómo va su negocio sin perseguir a nadie.": "Quotes, collections, inventory and alerts in order, so you know how your business is doing without chasing anyone.",
"Ver plataformas": "See platforms", "Etapas del Método Ronin": "Stages of the Ronin Method",
"Mapear": "Map", "Diseñar": "Design", "Construir": "Build", "Evolucionar": "Evolve", "MAPEAR": "MAP", "DISEÑAR": "DESIGN", "CONSTRUIR": "BUILD",
"Control no es ver más.": "Control is not seeing more.", "Es que las cosas no se le escapen.": "It is nothing slipping past you.",
"Queda registrado": "It is on record", "Cada venta, cita o entrega, con quién la hizo y cuándo.": "Every sale, appointment or delivery, with who did it and when.",
"Le avisa a tiempo": "It warns you in time", "Antes de que algo venza, se atrase o se acabe.": "Before something expires, runs late or runs out.",
"No se salta pasos": "No skipped steps", "Sin la revisión o la autorización, no avanza.": "Without the review or the approval, it does not move forward.",
"Hace lo repetitivo": "It does the repetitive work", "Recordatorios y documentos salen solos; lo importante lo aprueba usted.": "Reminders and documents go out on their own; you approve what matters.",
"Método Ronin": "Ronin Method", "Antes de construir,": "Before we build,", "entendemos cómo trabaja su equipo.": "we learn how your team works.",
"Primero hacemos visible cómo se mueve hoy la operación. Después decidimos dónde aporta la automatización y dónde debe quedarse una persona. Es el mismo método en cada plataforma y en cada proyecto a la medida.": "First we make today's operation visible. Then we decide where automation helps and where a person should stay. It is the same method in every platform and every custom project.",
"En desorden": "In disorder",
"Documentamos entradas, herramientas, decisiones, responsables y los puntos donde el trabajo se detiene.": "We document inputs, tools, decisions, owners and the points where work stops.",
"Acción": "Action", "Revisión de su operación": "Review of your operation", "Entregable": "Deliverable", "Mapa del flujo actual": "Map of the current workflow",
"Dibujamos cómo debe funcionar el proceso: qué hace el sistema, qué hace su equipo y cómo sabrá que funciona.": "We draw how the process should work: what the system does, what your team does and how you will know it works.",
"Diseño del flujo y puntos de control": "Workflow and checkpoint design", "Plan de automatización priorizado": "Prioritized automation plan",
"Integramos el sistema con las herramientas acordadas y lo probamos con casos reales de su operación.": "We connect the system to the agreed tools and test it with real cases from your operation.",
"Construcción por etapas": "Build in stages", "Flujo en producción": "Workflow in production",
"Medimos, ajustamos reglas y mantenemos la herramienta útil conforme cambia su negocio.": "We measure, adjust the rules and keep the tool useful as your business changes.",
"Acompañamiento mensual": "Monthly support", "Reporte y mejoras continuas": "Report and ongoing improvements",
"Baje para pasar a la siguiente etapa. Suba para regresar.": "Scroll down for the next stage. Scroll up to go back.",
"Operaciones reales.": "Real operations.", "Cómo estaban y qué cambió.": "Where they started and what changed.",
"Tres negocios de la frontera. Le contamos el punto de partida y lo que se construyó, sin cifras que no podamos demostrar.": "Three businesses from the border region. We tell you where they started and what was built, with no figures we cannot prove.",
"Tablero de dirección de Orka con precios, márgenes y crédito": "Orka leadership dashboard with prices, margins and credit",
"Comercializadora · Juárez y Texas": "Trading company · Juárez and Texas", "Punto de partida": "Starting point", "Hoy": "Today", "Se construyó": "What we built",
"Todo vivía en un Excel. Cada hora se compartía con una agencia externa que lo convertía en tableros de Power BI.": "Everything lived in one Excel file. Every hour it was shared with an outside agency that turned it into Power BI dashboards.",
"Ventas, precios, crédito y clientes en una sola plataforma, con los tableros integrados. Llevan dos años operando sobre ella.": "Sales, pricing, credit and clients in a single platform, with the dashboards built in. They have been running on it for two years.",
"Tablero de Kanri": "Kanri dashboard", "Taller de diseño y fabricación · Juárez": "Design and fabrication shop · Juárez",
"Los procesos eran claros, pero cotizar, comprar, producir y cobrar se seguían en hojas y mensajes.": "The processes were clear, but quoting, purchasing, production and collections were tracked in sheets and messages.",
"El taller opera en Kanri de la cotización al cobro.": "The shop runs on Kanri from quote to payment.",
"Auditorías por sucursal: cumplimiento, puntos críticos y estado": "Audits by location: compliance, critical items and status",
"Cadena de steakhouses · El Paso y Lubbock": "Steakhouse chain · El Paso and Lubbock", "Seis sucursales": "Six locations",
"Que las seis operaran igual sin que el dueño tuviera que estar en cada una.": "Have all six run the same way without the owner being at each one.",
"Una auditoría de 170 puntos en 16 áreas que se hace desde el celular, con foto y calificación por sucursal. De ahí nació Kata.": "A 170-point audit across 16 areas done from a phone, with photos and a score per location. Kata grew out of it.",
"Auditoría de 15 minutos": "15-minute audit (Spanish)",
"Dos caminos": "Two paths", "Dos formas de trabajar con Ronin.": "Two ways to work with Ronin.", "Elija la suya.": "Pick yours.",
"Tenemos plataformas listas para varios giros. Cuando su proceso no cabe en ninguna, la diseñamos con usted, con el mismo método.": "We have ready platforms for several industries. When your process does not fit any of them, we design one with you, with the same method.",
"01 · Productos": "01 · Products", "Software listo para su giro": "Software ready for your industry",
"Talleres, restaurantes, colegios, clínicas y gimnasios. Cada plataforma tiene su página y le dice en qué etapa está.": "Shops, restaurants, schools, clinics and gyms. Each platform has its own page and tells you what stage it is in.",
"Ver productos": "See products", "02 · A la medida": "02 · Custom", "Una herramienta para su proceso": "A tool for your process",
"Para el proceso que no cabe en ningún software. Lo mapeamos, lo diseñamos y lo construimos con usted, por etapas.": "For the process that does not fit any software. We map it, design it and build it with you, in stages.",
"Conocer el servicio": "See the service", "Plataformas": "Platforms", "hechas para su giro.": "made for your industry.",
"Cada una nació de un problema operativo concreto. Le decimos en qué etapa está, para que sepa qué va a encontrar.": "Each one came from a specific operational problem. We tell you what stage it is in, so you know what to expect. Product pages are in Spanish.",
"Talleres y manufactura": "Shops and manufacturing", "En producción en IMC Design": "In production at IMC Design",
"De la cotización al cobro en un solo sistema: compras, piso, calidad y entregas.": "From quote to payment in one system: purchasing, shop floor, quality and deliveries.",
"Restaurantes con sucursales": "Multi-location restaurants", "Construida con una cadena de seis sucursales": "Built with a six-location chain",
"Auditorías de limpieza, aperturas, compras, inventario y producción, a la vista desde el celular.": "Cleaning audits, openings, purchasing, inventory and production, all visible from your phone.",
"Colegios": "Schools", "Demostración con datos de ejemplo": "Demo with sample data",
"Alumnos, colegiaturas, asistencia, calificaciones y avisos, con app para familias.": "Students, tuition, attendance, grades and notices, with an app for families.",
"Gimnasios": "Gyms", "Demostración disponible": "Demo available",
"Membresías, clases, accesos y pagos de uno o varios gimnasios en un tablero.": "Memberships, classes, access and payments for one or several gyms on one dashboard.",
"Asistente de voz": "Voice assistant", "En demostración": "In demo", "Contesta las llamadas que su negocio hoy pierde y le entrega el dato.": "Answers the calls your business misses today and hands you the details.",
"Clínicas y consultorios": "Clinics and practices", "En desarrollo": "In development", "Expediente digital, citas y cobros de su clínica en un solo lugar.": "Digital records, appointments and payments for your clinic in one place.",
"Renta de vestidos": "Dress rental", "Rentas, calendario por vestido, inventario y catálogo en línea.": "Rentals, a calendar per dress, inventory and an online catalog.",
"IA": "AI", "Project Management y diseño de herramientas con IA integrada": "Project management and tool design with built-in AI", "Software": "Software", "a la medida.": "built to fit.",
"¿Su proceso no cabe en ningún software? Un gestor de proyectos de Ronin revisa cómo trabaja su negocio, diseña una herramienta a su medida, la construye por etapas y lo acompaña hasta que su equipo la usa a diario.": "Your process does not fit any software? A Ronin project manager reviews how your business works, designs a tool to fit it, builds it in stages and stays with you until your team uses it every day.",
"El diagnóstico de 30 minutos": "The 30-minute diagnostic", "Usted trae": "You bring", "Un proceso suyo y cómo lo hacen hoy.": "One process of yours and how you do it today.",
"Se lleva": "You leave with", "Claro dónde se detiene y qué le conviene: una plataforma lista, una herramienta a la medida o, por ahora, nada.": "A clear view of where it stops and what suits you: a ready platform, a custom tool or, for now, nothing.",
"No hay": "Not included", "Cotización en esa reunión.": "A quote in that meeting.", "Cómo se cobra": "How we charge",
"Por etapas, y después una mensualidad cerrada para mantener la herramienta.": "In stages, and then a fixed monthly fee to maintain the tool.",
"Las cifras y los tiempos se definen con el alcance, después del diagnóstico. Si hace falta ir a su negocio a levantar el mapa completo, esa visita se cobra y se acredita al proyecto.": "Amounts and timing are set with the scope, after the diagnostic. If we need to visit your business to draw the full map, that visit is charged and credited to the project.",
"¿Prefiere empezar a solas?": "Rather start on your own?",
"El diagnóstico exprés son 12 preguntas y toma 5 minutos. Al terminar ve en pantalla dónde están sus cuellos de botella y qué conviene revisar primero.": "The express diagnostic is 12 questions and takes 5 minutes. When you finish, you see on screen where your bottlenecks are and what to review first. It is in Spanish.",
"Hacer el diagnóstico exprés": "Take the express diagnostic", "En 30 minutos sabrá si conviene construirlo.": "In 30 minutes you will know if it is worth building.",
"Diagnóstico de 30 minutos · sin costo": "30-minute diagnostic · free", "Por qué Ronin": "Why Ronin", "No empiece": "Do not start", "por la IA.": "with AI.",
"Si el proceso está desordenado, la IA lo desordena más rápido. Primero se dibuja cómo se trabaja hoy; después se decide qué se automatiza y qué sigue en manos de una persona.": "If the process is a mess, AI makes the mess faster. First we draw how the work is done today; then we decide what gets automated and what stays in a person's hands.",
"Orden antes que automatización": "Order before automation", "La automatización entra donde ya hay orden, nunca antes.": "Automation goes in where there is already order, never before.",
"Una persona aprueba lo importante": "A person approves what matters", "La herramienta prepara; su equipo decide antes de enviar, cobrar o facturar.": "The tool prepares; your team decides before sending, charging or invoicing.",
"Software propio": "Our own software", "Cada plataforma la diseñamos y la construimos nosotros, en Ciudad Juárez.": "We design and build every platform ourselves, in Ciudad Juárez.",
"Soporte con quien lo construyó": "Support from the people who built it", "Usted habla con el equipo que hizo la herramienta, no con un intermediario.": "You talk to the team that made the tool, not to a middleman.",
"Siguiente paso": "Next step", "¿Qué proceso": "Which process", "lo tiene detenido?": "is holding you back?",
"Déjenos sus datos y le escribimos por WhatsApp para agendar su diagnóstico. Lo atiende el mismo equipo que construye las plataformas.": "Leave your details and we will message you on WhatsApp to book your diagnostic. You deal with the same team that builds the platforms.",
"Julio César Ibarra, fundador": "Julio César Ibarra, founder", "Le contesta en menos de 24 horas hábiles. También en": "You get a reply within 24 business hours. Also at",
"Respuestas": "Clear", "claras.": "answers.",
"¿Qué es Ronin Studio?": "What is Ronin Studio?",
"Ronin Studio es un estudio de software de Ciudad Juárez, Chihuahua, que diseña y construye el software con el que opera un negocio todos los días. Trabaja de dos formas: plataformas listas por giro, como Kanri para talleres y Kata para restaurantes con sucursales, y herramientas a la medida para el proceso que no cabe en ningún software.": "Ronin Studio is a software studio in Ciudad Juárez, Chihuahua, that designs and builds the software a business runs on every day. It works in two ways: ready platforms by industry, such as Kanri for shops and Kata for multi-location restaurants, and custom tools for the process that does not fit any software.",
"¿Qué plataformas tiene Ronin Studio?": "What platforms does Ronin Studio have?",
"Ronin Studio tiene Kanri para talleres y manufactura, Kata para restaurantes con sucursales, Vértice para colegios, Dojo para gimnasios, Aló, un asistente de voz que contesta llamadas, Medelia para clínicas y consultorios, y Atelia para renta de vestidos. Kanri ya está en producción; Medelia y Atelia están en desarrollo. De las demás puede agendar una demostración por WhatsApp.": "Ronin Studio has Kanri for shops and manufacturing, Kata for multi-location restaurants, Vértice for schools, Dojo for gyms, Aló, a voice assistant that answers calls, Medelia for clinics and practices, and Atelia for dress rental. Kanri is already in production; Medelia and Atelia are in development. You can book a demo of the others on WhatsApp.",
"¿Me conviene una plataforma lista o un software a la medida?": "Should I get a ready platform or custom software?",
"Ronin Studio recomienda empezar por la demostración si su giro está entre sus plataformas, porque la base ya está construida. Si su proceso no cabe en ninguna, el diagnóstico de 30 minutos define si conviene construir una herramienta a su medida. Agende por WhatsApp una demostración o un diagnóstico, según su caso.": "Ronin Studio recommends starting with the demo if your industry is among its platforms, because the base is already built. If your process does not fit any of them, the 30-minute diagnostic settles whether a custom tool is worth building. Book a demo or a diagnostic on WhatsApp, whichever applies.",
"¿Para qué procesos sirve una herramienta a la medida?": "What processes is a custom tool good for?",
"Una herramienta a la medida de Ronin Studio está pensada para el proceso que no cabe en ningún software: el dato importante que vive en un Excel que solo una persona entiende, el seguimiento que depende de que alguien se acuerde de contestar un chat o el sistema que su equipo dejó para volver a la hoja de cálculo. Primero se mapea cómo se trabaja hoy y después se diseña la herramienta. Agende por WhatsApp un diagnóstico.": "A custom tool from Ronin Studio is meant for the process that does not fit any software: the key data that lives in an Excel file only one person understands, the follow-up that depends on someone remembering to answer a chat, or the system your team dropped to go back to the spreadsheet. First we map how the work is done today, then we design the tool. Book a diagnostic on WhatsApp.",
"¿Qué pasa en el diagnóstico de 30 minutos?": "What happens in the 30-minute diagnostic?",
"En el diagnóstico de 30 minutos, Ronin Studio revisa con usted un proceso concreto de su negocio: quién lo hace, con qué herramientas y dónde se detiene. En esa reunión no se cotiza, y si no conviene construir una herramienta, se lo decimos. Agende su diagnóstico por WhatsApp.": "In the 30-minute diagnostic, Ronin Studio reviews one specific process of your business with you: who does it, with what tools and where it stops. There is no quote in that meeting, and if a tool is not worth building, we tell you. Book your diagnostic on WhatsApp.",
"¿En qué parte de mi proceso conviene usar inteligencia artificial?": "Where in my process should I use artificial intelligence?",
"Ronin Studio recomienda usar la inteligencia artificial solo en los pasos de un proceso que ya está en orden, porque si el proceso está desordenado, la IA lo desordena más rápido. Por eso primero dibuja cómo se trabaja hoy y después decide qué se automatiza y qué sigue en manos de una persona. La herramienta prepara el trabajo y su equipo aprueba lo importante antes de enviar, cobrar o facturar.": "Ronin Studio recommends using artificial intelligence only in the steps of a process that is already in order, because if the process is a mess, AI makes the mess faster. That is why it first draws how the work is done today and then decides what gets automated and what stays in a person's hands. The tool prepares the work and your team approves what matters before sending, charging or invoicing.",
"¿Ya tienen agentes de IA trabajando?": "Do you already have AI agents at work?",
"Sí, dos. En Mono Atelier, un proyecto propio de Ronin Studio, un agente arma cotizaciones y genera el estado de resultados con los datos del sistema, y una persona revisa antes de enviar. En Lana, una aplicación de finanzas personales, un asistente responde qué puede pagar cada quien con sus ingresos y gastos.": "Yes, two. At Mono Atelier, Ronin Studio's own project, an agent puts quotes together and generates the income statement from the system's data, and a person reviews before anything is sent. In Lana, a personal finance app, an assistant tells each person what they can afford based on their income and expenses.",
"¿Cómo trabaja Ronin Studio un proyecto a la medida?": "How does Ronin Studio run a custom project?",
"Ronin Studio trabaja cada proyecto a la medida en cuatro etapas: mapear, diseñar, construir y evolucionar. Primero documenta cómo se mueve hoy la operación; luego diseña qué hace el sistema y qué hace su equipo; después lo construye por etapas y lo prueba con casos reales, y al final lo mide, lo ajusta y lo mantiene con acompañamiento mensual.": "Ronin Studio runs every custom project in four stages: map, design, build and evolve. First it documents how the operation moves today; then it designs what the system does and what your team does; then it builds in stages and tests with real cases, and finally it measures, adjusts and maintains it with monthly support.",
"¿Cuánto cuesta un software a la medida con Ronin Studio?": "How much does custom software from Ronin Studio cost?",
"Un software a la medida con Ronin Studio se cobra por etapas y, después, con una mensualidad cerrada para mantener la herramienta; las cifras se definen con el alcance, después del diagnóstico. Cada plataforma lista se cotiza según su operación, por ejemplo por sucursales en Kata o por alumnos en Vértice. Agende por WhatsApp un diagnóstico o una demostración.": "Custom software from Ronin Studio is charged in stages and then with a fixed monthly fee to maintain the tool; the amounts are set with the scope, after the diagnostic. Each ready platform is quoted for your operation, for example by location in Kata or by student in Vértice. Book a diagnostic or a demo on WhatsApp.",
"¿Cuánto tarda en estar lista una herramienta a la medida?": "How long does a custom tool take?",
"El tiempo de una herramienta a la medida se define con el alcance, después del diagnóstico de 30 minutos. Ronin Studio la integra con las herramientas acordadas, la construye por etapas, la prueba con casos reales de su operación y lo acompaña hasta que su equipo la usa a diario. Agende por WhatsApp un diagnóstico.": "The timing of a custom tool is set with the scope, after the 30-minute diagnostic. Ronin Studio connects it to the agreed tools, builds it in stages, tests it with real cases from your operation and stays with you until your team uses it every day. Book a diagnostic on WhatsApp.",
"¿Quién da el soporte?": "Who provides support?",
"El soporte de cada plataforma y de cada herramienta a la medida lo da el mismo equipo de Ronin Studio que la construye. Usted habla directo con quien hizo la herramienta, no con un intermediario, y en los proyectos a la medida el mantenimiento se cubre con una mensualidad cerrada.": "Support for every platform and every custom tool comes from the same Ronin Studio team that builds it. You talk directly to the people who made the tool, not to a middleman, and in custom projects maintenance is covered by a fixed monthly fee.",
"¿Dónde está Ronin Studio?": "Where is Ronin Studio?",
"Ronin Studio está en Ciudad Juárez, Chihuahua, México, donde diseña y construye cada una de sus plataformas. El primer paso se agenda por WhatsApp: una demostración si su giro tiene plataforma, o un diagnóstico de 30 minutos si busca una herramienta a la medida.": "Ronin Studio is in Ciudad Juárez, Chihuahua, Mexico, where it designs and builds each of its platforms. The first step is booked on WhatsApp: a demo if there is a platform for your industry, or a 30-minute diagnostic if you want a custom tool.",
"Catálogo": "Catalog", "y proyectos del estudio.": "and studio projects.", "Restaurantes": "Restaurants",
"Caja, cocina, inventario y costo por platillo en una sola app. Primer cliente operando.": "Register, kitchen, inventory and cost per dish in a single app. First client running on it.",
"Muebles a la medida": "Custom furniture", "Proyecto propio con un año en operación: cotización, seguimiento a clientes y facturación de un taller de muebles.": "Our own project, one year in operation: quoting, client follow-up and invoicing for a furniture workshop.",
"Ingeniería industrial": "Industrial engineering", "Estudios de tiempo, balanceo de línea y capacidad a partir de un video.": "Time studies, line balancing and capacity from a video.",
"Finanzas personales": "Personal finance", "Gastos, ingresos y flujo de efectivo, con un asistente que responde qué puede pagar. En uso diario.": "Expenses, income and cash flow, with an assistant that tells you what you can afford. In daily use.",
"Moda y confección": "Fashion and tailoring", "Pedidos a la medida, avance de cada prenda y pagos.": "Made-to-measure orders, progress of each garment and payments.",
"Transporte de personal": "Employee transport", "Auditoría del servicio en tres vías: personal, maquiladora y transportista.": "Three-way service audit: employees, manufacturing plant and carrier.",
"Software de operación y herramientas a la medida.": "Operations software and custom tools.", "Por giro": "By industry", "Clínicas": "Clinics",
"Estudio": "Studio", "Diagnóstico exprés": "Express diagnostic", "Contacto": "Contact", "Correo": "Email", "Privacidad": "Privacy", "Términos": "Terms", "Datos": "Data",
"Agende su diagnóstico": "Book your diagnostic", "Dos preguntas y sus datos. Le escribimos por WhatsApp para acordar la hora.": "Two questions and your details. We will message you on WhatsApp to agree on a time.",
"¿Qué tipo de negocio tiene?": "What kind of business do you have?", "Colegio": "School", "Restaurante": "Restaurant", "Clínica o consultorio": "Clinic or practice",
"Taller o manufactura": "Shop or manufacturing", "Gimnasio": "Gym", "Otro": "Other", "¿Quién decide en su negocio?": "Who makes the decision in your business?",
"Yo": "I do", "Yo, con alguien más": "I do, with someone else", "Otra persona": "Someone else", "Su nombre": "Your name", "Nombre del negocio": "Business name",
"Agendar mi diagnóstico": "Book my diagnostic", "Al enviar acepta el": "By sending you accept the", "aviso de privacidad": "privacy notice (Spanish)",
"Prefiero escribir por WhatsApp": "I would rather message on WhatsApp", "Vista previa: no se envió ningún dato.": "Preview: no data was sent.",
"Estudio de software de Ciudad Juárez que construye plataformas por giro y herramientas a la medida para la operación de un negocio.": "Software studio in Ciudad Juárez that builds platforms by industry and custom tools for running a business.",
"Fundador": "Founder",
}
for n in ("Kanri", "Kata", "Vértice", "Dojo", "Aló", "Medelia", "Atelia"):
    T["Ver " + n] = "See " + n
    if n != "Medelia": T["Pantalla de " + n] = n + " screen"  # Medelia todavía no tiene captura

# Textos dentro de los programas de la página
JS = [
('general: "Hola, buenas. Quiero agendar un diagnóstico con Ronin Studio."', 'general: "Hello. I would like to book a diagnostic with Ronin Studio."'),
('medida: "Hola, buenas. Quiero agendar un diagnóstico de 30 minutos para un proceso de mi negocio."', 'medida: "Hello. I would like to book a 30-minute diagnostic for a process in my business."'),
('producto: "Hola, buenas. Quiero agendar una demostración de {p}."', 'producto: "Hello. I would like to book a demo of {p}."'),
('" (web Ronin · "', '" (web Ronin EN · "'),
('["En desorden", "Ordenando", "En flujo", "En producción"]', '["In disorder", "Getting in order", "Flowing", "In production"]'),
('return producto ? "una demostración de " + producto : cfg.pide', 'return producto ? "a demo of " + producto : cfg.pide'),
('producto ? "Agende su demostración de " + producto : cfg.titulo', 'producto ? "Book your demo of " + producto : cfg.titulo'),
('producto ? "Agendar mi demostración" : textoEnviar', 'producto ? "Book my demo" : textoEnviar'),
('wa("Hola, buenas. Quiero agendar " + pide() + ".")', 'wa("Hello. I would like to book " + pide() + ".")'),
('d.necesidad ? "" : "Elija una opción."', 'd.necesidad ? "" : "Pick an option."'), ('d.decide ? "" : "Elija una opción."', 'd.decide ? "" : "Pick an option."'),
('"Escriba su nombre."', '"Enter your name."'), ('"Escriba el nombre."', '"Enter the name."'), ('"Escriba su número con 10 dígitos."', '"Enter your number, 10 digits."'),
('"Hola, buenas. Soy " + d.nombre + ", de " + d.negocio + ". Quiero agendar " + pide() + ". "', '"Hello. I am " + d.nombre + ", from " + d.negocio + ". I would like to book " + pide() + ". "'),
('". Decide: " + d.decide + ". Mi WhatsApp: " + d.whatsapp', '". Who decides: " + d.decide + ". My WhatsApp: " + d.whatsapp'),
('"Gracias, " + d.nombre', '"Thank you, " + d.nombre'), ('d.decide === "Otra persona"', 'd.decide === "Someone else"'),
('"Le escribimos por WhatsApp para acordar la hora. Mientras, puede compartir esta página con quien decide."', '"We will message you on WhatsApp to agree on a time. Meanwhile, you can share this page with whoever decides."'),
('"Compartir con quien decide"', '"Share with whoever decides"'),
('"Le comparto " + (producto || cfg.producto) + (producto || cfg.web !== "Ronin" ? ", de Ronin Studio" : "") + ". Aquí se ve cómo funciona: " + enlace + " Si le interesa, ahí mismo puede agendar."', '"Sharing " + (producto || cfg.producto) + (producto ? ", by Ronin Studio" : "") + " with you. Here you can see how it works: " + enlace + " If you are interested, you can book right there."'),
('"Le escribimos por WhatsApp para acordar la hora.", "Escribir ahora por WhatsApp"', '"We will message you on WhatsApp to agree on a time.", "Message now on WhatsApp"'),
('"No pudimos enviar sus datos", "Mándelos por WhatsApp: el mensaje ya está escrito.", "Enviar por WhatsApp"', '"We could not send your details", "Send them on WhatsApp: the message is already written.", "Send on WhatsApp"'),
]
CFG = {"web": "Ronin EN", "producto": "Ronin Studio", "url": "https://www.roninstudio.com.mx/en/", "pide": "a diagnostic with Ronin Studio",
       "titulo": "Book your diagnostic", "etiqueta": "Type of business",
       "claves": {"School": "escuelas", "Restaurant": "restaurantes", "Clinic or practice": "clinicas", "Shop or manufacturing": "manufactura", "Gym": "gimnasios", "Other": "otro"}}
WA = [("Hola, buenas. Quiero agendar un diagnóstico con Ronin Studio.", "Hello. I would like to book a diagnostic with Ronin Studio."),
      ("Hola, buenas. Quiero agendar un diagnóstico de 30 minutos para un proceso de mi negocio.", "Hello. I would like to book a 30-minute diagnostic for a process in my business."),
      ("Hola, buenas. Quiero agendar una demostración de ", "Hello. I would like to book a demo of "), ("(web Ronin · ", "(web Ronin EN · ")]

faltan, usados = [], set()
def tr(x):
    limpio = html.unescape(x.strip())
    if not re.search(r"[A-Za-zÁ-ú]{2}", limpio) or limpio in IGUAL: return x
    if limpio not in T: faltan.append(limpio); return x
    usados.add(limpio)
    return x.replace(x.strip(), html.escape(T[limpio], quote=False))

def cambia(s, a, b, n=1):
    if s.count(a) != n: sys.exit(f"build-en: esperaba {n} y hay {s.count(a)} de: {a[:90]}")
    return s.replace(a, b)

# 1. Cabeza y cambio de idioma
s = src
s = cambia(s, '<html lang="es-MX">', '<html lang="en">')
s = cambia(s, '<link rel="canonical" href="https://www.roninstudio.com.mx/">', '<link rel="canonical" href="https://www.roninstudio.com.mx/en/">')
s = cambia(s, 'og:url" content="https://www.roninstudio.com.mx/"', 'og:url" content="https://www.roninstudio.com.mx/en/"')
s = cambia(s, 'content="es_MX"', 'content="en_US"')
s = cambia(s, '<a class="idioma" href="/en/" hreflang="en" lang="en" aria-label="English version">EN</a>', '<a class="idioma" href="/" hreflang="es" lang="es" aria-label="@@es">@@ES</a>')
s = cambia(s, '<a href="/en/" hreflang="en" lang="en">English</a>', '<a href="/" hreflang="es" lang="es">@@Espanol</a>', 2)

# 2. Etiquetas y textos
partes = re.split(r"(<script\b.*?</script>|<style\b.*?</style>|<!--.*?-->|<[^>]+>)", s, flags=re.S)
ATR = re.compile(r'\b(alt|aria-label|title|placeholder|data-rotulo|value)="([^"]*)"')
def etiqueta(t):
    if t.startswith("<script") and "application/ld+json" in t[:60]:
        d = json.loads(t[t.index(">") + 1:t.rindex("</script>")])
        def baja(x, k=""):
            if isinstance(x, dict): return {a: baja(b, a) for a, b in x.items()}
            if isinstance(x, list): return [baja(b, k) for b in x]
            return html.unescape(tr(x)) if k in ("name", "text", "description", "jobTitle") and x not in ("Ciudad Juárez", "El Paso") else x
        return '<script type="application/ld+json">' + json.dumps(baja(d), ensure_ascii=False) + "</script>"
    if t.startswith(("<script", "<style", "<!--")): return t
    if t.startswith("<meta"):
        return re.sub(r'content="([^"]*)"', lambda m: 'content="%s"' % tr(m[1]), t) if re.search(r'(name="description"|og:title|og:description|og:site_name)', t) else t
    t = ATR.sub(lambda m: '%s="%s"' % (m[1], m[2] if m[2].startswith("@@") else tr(m[2]).replace('"', "&quot;")), t)
    def wa(m):
        x = unquote(m[2])
        for a, b in WA: x = x.replace(a, b)
        return m[1] + quote(x, safe="") + '"'
    return re.sub(r'(href="https://wa\.me/\d+\?text=)([^"]*)"', wa, t)
s = "".join(etiqueta(p) if p.startswith("<") else (p if p.startswith("@@") else tr(p)) for p in partes if p)
s = s.replace("@@Espanol", "Español").replace('"@@es"', '"Versión en español"').replace("@@ES", "ES")

# 3. Programas
for a, b in JS: s = cambia(s, a, b)
s, n = re.subn(r'(<script type="application/json" id="fm-datos">).*?(</script>)', lambda m: m[1] + json.dumps(CFG, ensure_ascii=False) + m[2], s, flags=re.S)
if n != 1: sys.exit("build-en: no encontré #fm-datos")

if faltan: sys.exit("build-en: textos sin traducción:\n  - " + "\n  - ".join(dict.fromkeys(faltan)))
sobran = [k for k in T if k not in usados]
if sobran: print("Traducciones que ya no se usan:", *sobran, sep="\n  - ")
(RAIZ / "en").mkdir(exist_ok=True)
(RAIZ / "en" / "index.html").write_text(s, encoding="utf-8")
print("en/index.html listo:", len(s), "caracteres,", len(usados), "textos traducidos")
