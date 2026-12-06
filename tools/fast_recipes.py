"""Fasting-day (vrat) dishes for the weekly fast: one meal, filling and high in protein.

Original write-ups of common home methods in this app's own words, for this kitchen (two stoves, pressure
cookers, an air fryer, no oven). They follow the usual vrat rules: no grains, pulses, onion or garlic;
sendha namak (rock salt) instead of table salt; ghee or groundnut oil; cumin, green chilli, black pepper and
ginger as the spices. Household customs differ, so check them against your own.

Same format as world_recipes.py. FAST_IDS also marks the existing sabudana khichdi as a fasting dish.
"""

from world_recipes import I

ROCK = lambda q="½ tsp", g=3: I("salt", "Sendha namak (rock salt)", q, g)  # noqa: E731

FAST = [
    dict(id="vrat-aloo-jeera", title="Vrat aloo jeera with peanuts", cuisine="Indian", region="", course="main",
         diet="veg", time="25 min", uses="Pressure cooker and stove", serving="1 plate (about 250 g)",
         keeps="Fridge 2 days; reheat in a pan with a splash of water",
         intro="Boiled potatoes tossed in ghee with cumin, green chilli and crushed roasted peanuts, finished with "
               "lemon. The standard fasting-day plate; eat it with curd for protein.",
         ing=[("Potatoes", [I("potato", "Potatoes", "3 medium (about 400 g)", 400), I("water", "Water for the cooker", "1 cup", 0)]),
              ("Tempering", [I("ghee", "Ghee", "1½ tbsp", 20), I("cumin", "Cumin seeds", "1 tsp", 3),
                             I("greenchilli", "Green chillies, chopped", "2", 6), I("ginger", "Ginger, grated", "1 cm", 4),
                             I("peanuts", "Roasted peanuts, coarsely crushed", "40 g", 40), ROCK("¾ tsp", 4),
                             I("pepper", "Black pepper, crushed", "¼ tsp", 0.6),
                             I("lemon", "Lemon juice", "1 tbsp", 15), I("coriander", "Coriander leaves, chopped", "2 tbsp", 4)])],
         steps=["Boil. Pressure-cook the whole potatoes with 1 cup water for 3 whistles on medium (about 10 minutes). "
                "Let the pressure drop, peel and cut into 2 cm cubes. Boiled potatoes keep 2 days in the fridge, so "
                "they can be done in a batch session.",
                "Temper. Heat the ghee in a wide pan on medium. Add cumin; when it darkens and smells nutty "
                "(20 seconds), add green chilli and ginger and stir 30 seconds.",
                "Toss. Add the potatoes, rock salt and pepper. Toss on medium-high for 5 minutes until the edges "
                "colour. Add the peanuts and toss 1 minute more.",
                "Finish. Off the heat, squeeze in the lemon and scatter coriander. Serve with a bowl of curd."],
         tips=[("More protein", "Serve with 200 g curd and a glass of milk: that's about 20 g more protein.")]),

    dict(id="makhana-kheer", title="Makhana kheer", cuisine="Indian", region="", course="breakfast", diet="veg",
         time="25 min", uses="Stove", serving="1 bowl (about 300 ml)", keeps="Fridge 2 days; eat cold or warm",
         intro="Roasted fox nuts simmered in milk until soft and creamy, sweetened with jaggery and cardamom. "
               "A filling fasting breakfast or dinner with about 12 g of protein.",
         ing=[("Kheer", [I("ghee", "Ghee", "1 tsp", 5), I("makhana", "Makhana (fox nuts)", "30 g (about 1½ cups)", 30),
                         I("milk", "Milk", "400 ml", 412), I("almonds", "Almonds, sliced", "8", 10),
                         I("jaggery", "Jaggery, grated", "2 tbsp", 25, "or sugar"),
                         I("cardamom", "Cardamom, crushed", "2 pods", 0.6)])],
         steps=["Roast. Warm the ghee in a heavy pan on low. Roast the makhana 5–6 minutes, stirring, until one "
                "crushes crisply between your fingers. Crush half of them roughly with a rolling pin.",
                "Simmer. Add the milk, bring to a boil, then simmer on low for 12–15 minutes, stirring every couple "
                "of minutes so it doesn't catch, until the makhana is soft and the milk is reduced by about a quarter.",
                "Sweeten off the heat. Add cardamom and almonds. Take off the stove, wait 2 minutes, then stir in the "
                "jaggery (jaggery added to boiling milk can curdle it)."]),

    dict(id="banana-curd-nut-bowl", title="Banana, curd and nut bowl", cuisine="Indian", region="", course="breakfast",
         diet="veg", time="5 min", uses="No cooking", serving="1 large bowl", keeps="Make fresh",
         intro="Thick curd with sliced banana, roasted peanuts, almonds and a little honey. Five minutes, about "
               "15 g of protein, and fine for most fasts.",
         ing=[("Bowl", [I("curd", "Thick curd", "250 g", 250), I("banana", "Ripe banana, sliced", "1 large", 120),
                        I("peanuts", "Roasted peanuts", "20 g", 20), I("almonds", "Almonds, chopped", "8", 10),
                        I("honey", "Honey", "1 tsp", 7, "optional", True), I("cardamom", "Cardamom powder", "a pinch", 0.2)])],
         steps=["Assemble. Spoon the curd into a bowl, top with banana, peanuts and almonds, and drizzle honey.",
                "Vary the fruit. Apple, papaya or pomegranate work the same way."]),

    dict(id="air-fryer-sabudana-vada", title="Air fryer sabudana vada", cuisine="Indian", region="Maharashtra",
         course="main", diet="veg", time="30 min, plus 6 hours soaking", uses="Air fryer and pressure cooker",
         serving="6 vadas", keeps="Best hot; the mix keeps 1 day in the fridge",
         intro="Soaked sago, mashed potato and crushed peanuts shaped into patties and air-fried instead of "
               "deep-fried. Serve with curd.",
         ing=[("Vadas", [I("sabudana", "Sabudana, rinsed and soaked 6 hours", "100 g (dry)", 100),
                         I("potato", "Boiled potato, mashed", "2 medium (about 250 g)", 250),
                         I("peanuts", "Roasted peanuts, coarsely ground", "50 g", 50),
                         I("greenchilli", "Green chillies, finely chopped", "2", 6), I("cumin", "Cumin seeds", "1 tsp", 3),
                         I("ginger", "Ginger, grated", "1 cm", 4), I("coriander", "Coriander leaves", "2 tbsp", 4),
                         I("lemon", "Lemon juice", "2 tsp", 10), ROCK("¾ tsp", 4), I("ghee", "Ghee for brushing", "2 tsp", 9)])],
         steps=["Soak. Rinse the sabudana 2–3 times and soak it in just enough water to cover (about ⅔ cup) for "
                "6 hours or overnight. It's ready when a pearl squashes flat between your fingers.",
                "Mix. Drain any water. Mix everything except the ghee with your hands. Taste for salt. Shape into "
                "6 flat patties about 1.5 cm thick.",
                "Air-fry. Brush both sides with ghee. Air-fry at 190 °C for 10 minutes, turn, brush again and "
                "air-fry 6–8 minutes more until golden and crisp.",
                "Serve hot with curd or a peanut-curd chutney."],
         tips=[("Bursting vadas", "Too-wet sabudana bursts. Drain it well; add a spoon more peanut powder if the "
                                  "mix is sticky.")]),

    dict(id="vrat-paneer-tikka", title="Vrat paneer tikka (air fryer)", cuisine="Indian", region="", course="main",
         diet="veg", time="25 min, plus 30 minutes marinating", uses="Air fryer", serving="200 g paneer",
         keeps="Best hot",
         intro="Paneer cubes in a curd, cumin and black-pepper marinade with no onion, garlic or chilli powder, "
               "air-fried until charred at the edges. About 38 g of protein: the highest-protein fasting meal here.",
         ing=[("Marinade", [I("curd", "Thick curd", "60 g", 60), I("cumin", "Roasted cumin powder", "1 tsp", 2),
                            I("pepper", "Black pepper, crushed", "½ tsp", 1.2), I("ginger", "Ginger, grated", "1 cm", 4),
                            I("lemon", "Lemon juice", "1 tsp", 5), ROCK("½ tsp", 3), I("ghee", "Ghee, melted", "2 tsp", 9)]),
              ("Tikka", [I("paneer", "Paneer, 3 cm cubes", "200 g", 200), I("coriander", "Coriander leaves", "1 tbsp", 2)])],
         steps=["Marinate. Whisk the marinade, fold in the paneer gently and leave 30 minutes (up to 4 hours in the "
                "fridge).",
                "Air-fry. Preheat to 200 °C for 3 minutes. Lay the paneer in one layer and air-fry 8 minutes, turn "
                "and air-fry 4–5 minutes more until the edges brown.",
                "Serve with coriander and lemon, and a banana or fruit bowl if you want more."]),
]
FAST_IDS = {r["id"] for r in FAST} | {"sabudana-khichdi"}
