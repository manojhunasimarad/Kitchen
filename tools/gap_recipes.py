"""Indian home-cooking staples the app was missing: drinks, breads, dals, everyday sabzis and sweets.

Chosen to fill the gaps a broad Indian cookbook usually covers (chai and lassi, tawa breads, dal makhani,
kadhi, keema, rasam, halwa and kheer). Every recipe here is an original write-up of a common home method,
in this app's own words and quantities, for this kitchen: two stoves, an iron tawa, pressure cookers, an air
fryer and a fridge, but no oven. Nothing is copied from a cookbook.

Same format as world_recipes.py: I(nutrition/pantry key, name, display quantity, grams, note, optional).
Quantities are for the whole batch; yield_ says how many servings that makes.
"""

from world_recipes import I, SALT

GAP = [
    # ------------------------------------------------------------------ drinks
    dict(id="masala-chai", title="Masala chai", cuisine="Indian", region="", course="snack", diet="veg",
         time="8 min", uses="Stove", serving="1 cup (about 200 ml)", keeps="Drink hot",
         intro="Strong, milky tea brewed the street-stall way: tea and spices boiled in water first, then milk, then "
               "boiled again until it turns a deep caramel brown.",
         ing=[("Chai", [I("water", "Water", "120 ml", 0), I("milk", "Milk", "120 ml", 124),
                        I("tea", "Tea leaves or CTC granules", "2 tsp", 4),
                        I("ginger", "Ginger, crushed", "1 cm", 4), I("cardamom", "Green cardamom, crushed", "1 pod", 0.3),
                        I("sugar", "Sugar", "2 tsp", 8, "or to taste")])],
         steps=["Spices. Bring the water to a boil with the crushed ginger and cardamom; let it bubble 1 minute so the "
                "ginger flavours the water.",
                "Tea. Add the tea and sugar and boil 1 minute more, until the water is dark.",
                "Milk. Pour in the milk. Bring it up to a rolling boil, lower the heat as it rises, and let it rise "
                "and fall 2–3 times (about 2 minutes). The colour should go from beige to a deep tan.",
                "Strain. Pour through a tea strainer into the cup and press the leaves."],
         tips=[("Stronger, not bitter", "Boil longer after the milk goes in, not before. Long boiling in water alone "
                                        "makes it bitter."),
               ("Elaichi or adrak only", "Leave out one of the spices; for winter add 2 crushed black peppercorns "
                                         "or a small piece of cinnamon.")]),

    dict(id="lassi", title="Lassi, sweet or salted", cuisine="Indian", region="Punjab", course="snack", diet="veg",
         time="5 min", uses="Whisk or mixer", serving="1 tall glass", keeps="Drink fresh",
         intro="Thick whisked curd, either sweet with cardamom or salted with roasted jeera. About 7 g of protein a "
               "glass and a good way to finish curd that's turning sour.",
         ing=[("Lassi", [I("curd", "Thick curd, chilled", "200 g", 200), I("water", "Cold water", "60 ml", 0),
                         I("sugar", "Sugar", "1 tbsp", 12, "for sweet"),
                         I("cardamom", "Cardamom powder", "a pinch", 0.2, "for sweet")])],
         steps=["Whisk. Put the curd, sugar and half the water in a deep jug and whisk (or blend 20 seconds) until "
                "completely smooth and frothy.",
                "Adjust. Add the rest of the water until it pours thickly. Stir in the cardamom and serve cold."],
         var=["Salted (namkeen): skip sugar and cardamom; add ¼ tsp salt, a pinch of black salt and ¼ tsp roasted "
              "jeera powder, and a few torn mint leaves.",
              "Banana lassi: blend in 1 small ripe banana and use 2 tsp sugar instead of 1 tbsp."],
         tips=[("Sour curd", "Very sour curd needs a little more sugar, or make the salted version.")]),

    dict(id="haldi-doodh", title="Haldi doodh (turmeric milk)", cuisine="Indian", region="", course="snack",
         diet="veg", time="6 min", uses="Stove", serving="1 glass (250 ml)", keeps="Drink hot",
         intro="Warm milk simmered with turmeric, ginger and a pinch of black pepper, sweetened with jaggery once it's "
               "off the heat. A bedtime drink, about 8 g of protein.",
         ing=[("Milk", [I("milk", "Milk", "250 ml", 258), I("turmeric", "Turmeric powder", "½ tsp", 1.5),
                        I("ginger", "Ginger, grated", "½ cm", 2), I("pepper", "Black pepper, crushed", "a pinch", 0.2),
                        I("jaggery", "Jaggery or honey", "1 tsp", 5)])],
         steps=["Simmer. Heat the milk with the turmeric, ginger and pepper. When it comes to a boil, lower the heat "
                "and simmer 2 minutes, stirring.",
                "Sweeten off the heat. Take it off the stove, wait a minute, then stir in the jaggery or honey and "
                "strain into a glass."],
         tips=[("Why off the heat", "Jaggery added to boiling milk can make it split. Honey shouldn't be boiled "
                                    "either.")]),

    # ------------------------------------------------------------------ breads
    dict(id="tawa-naan", title="Tawa naan (no oven, no yeast)", cuisine="Indian", region="North India",
         course="side", diet="veg", time="20 min + 1 h resting", uses="Iron tawa, stove", serving="2 naans",
         keeps="Eat hot",
         intro="Soft, blistered naan made on the iron tawa. Curd and baking soda do the rising, and a few seconds "
               "straight over the flame give the charred spots.",
         ing=[("Dough", [I("maida", "Maida (or half maida, half atta)", "100 g", 100),
                         I("curd", "Curd", "2 tbsp", 30), I("bakingsoda", "Baking soda", "⅛ tsp", 0.6),
                         I("sugar", "Sugar", "½ tsp", 2), SALT("½ tsp", 2.5), I("oil", "Oil", "1 tsp", 4.5),
                         I("water", "Warm water", "about 35 ml", 0)]),
              ("To finish", [I("butter", "Butter or ghee", "1 tsp", 4.7),
                             I("garlic", "Garlic, finely chopped", "1 clove", 4, "for garlic naan", opt=True),
                             I("coriander", "Coriander leaves, chopped", "1 tbsp", 2, opt=True)])],
         steps=["Dough. Mix the maida, soda, sugar and salt. Add the curd and oil, then warm water a little at a time "
                "and knead 4–5 minutes into a dough softer than chapati dough. Cover and rest 1–2 hours.",
                "Shape. Divide into 2. Roll each into an oval about 5 mm thick, dusting lightly. Press on the "
                "chopped garlic and coriander, if using.",
                "Wet side down. Heat the iron tawa on high. Brush the back of the naan (the side without garlic) "
                "with water and lay it on the tawa wet side down; the water makes it stick.",
                "Cook. Within a minute bubbles rise all over. When the underside is spotted brown (1–1½ minutes), "
                "lift the naan off with a flat spatula and hold the top directly over the flame with tongs for "
                "20–30 seconds, moving it, until it blisters and chars in spots.",
                "Finish. Brush with butter right away. Wrap in a cloth while you make the second one."],
         tips=[("Tough naan", "The dough was too stiff or not rested. It should feel almost sticky."),
               ("Non-stick pan", "The wet-side trick only works on iron. On non-stick, cook one side, flip, then "
                                 "finish over the flame.")]),

    dict(id="missi-roti", title="Missi roti (besan and atta)", cuisine="Indian", region="Punjab & Rajasthan",
         course="side", diet="veg", time="25 min", uses="Tawa", serving="2 rotis", yield_=3,
         keeps="Eat hot, or pack within 2 hours",
         intro="A spiced besan-and-wheat flatbread with onion, chilli and ajwain. More protein than a phulka and "
               "good enough to eat with just curd and pickle. Two parts atta to one part besan rolls without tearing.",
         ing=[("Dough", [I("atta", "Atta", "120 g", 120), I("besan", "Besan", "60 g", 60),
                         I("onion", "Onion, very finely chopped", "½ small", 55), I("greenchilli", "Green chilli, minced", "1", 3),
                         I("coriander", "Coriander leaves, chopped", "2 tbsp", 6), I("ajwain", "Ajwain, crushed in your palm", "½ tsp", 1.2),
                         I("turmeric", "Turmeric", "¼ tsp", 0.75), I("chilli", "Red chilli powder", "½ tsp", 1.4),
                         SALT("½ tsp", 3), I("ghee", "Ghee, for the dough", "1 tbsp", 14),
                         I("water", "Water, added little by little", "about 100 ml", 0)]),
              ("To cook", [I("ghee", "Ghee, for brushing", "2 tsp", 9.4)])],
         steps=["Dough. Mix everything except the water and brushing ghee. Add water little by little and knead into "
                "a firm but pliable dough. Rest 10 minutes (knead it while the cooker whistles).",
                "Roll. Divide into 6 and roll each to about 15 cm, slightly thicker than a phulka. Dust with atta; "
                "besan dough tears if rolled too thin.",
                "Cook. Medium heat on the hot tawa: 2 minutes on the first side until dry spots appear, flip, about "
                "1½ minutes more, pressing the edges with a cloth so both sides get brown spots. Besan burns on high heat.",
                "Ghee. Brush both sides with ghee and serve hot."],
         serve="With soya butter masala, curd, onion slices and pickle, or alongside dal."),

    # ------------------------------------------------------------------ dals and curries
    dict(id="dal-makhani", title="Dal makhani", cuisine="Indian", region="Punjab", course="main", diet="veg",
         time="1 h 20 min + overnight soak", uses="Pressure cooker, stove", serving="1 bowl", yield_=3,
         keeps="Eat within 2 hours, or cool and refrigerate up to 2 days",
         intro="Whole black urad and a little rajma, cooked until creamy and simmered slowly with butter, tomato and "
               "a spoon of cream. Make it on a slow day; it tastes even better the next day.",
         ing=[("Dal", [I("wurad", "Whole black urad (sabut urad)", "100 g", 100),
                       I("rajma", "Rajma", "25 g", 25), SALT("1 tsp", 6), I("water", "Water, for cooking", "600 ml", 0)]),
              ("Masala", [I("butter", "Butter", "1½ tbsp", 20), I("oil", "Oil", "1 tsp", 4.5),
                          I("ginger", "Ginger, grated", "1 inch", 8), I("garlic", "Garlic, grated", "4 cloves", 16),
                          I("greenchilli", "Green chilli, slit", "1", 3),
                          I("tomato", "Tomatoes, pureed or finely grated", "2", 200),
                          I("kashmiri", "Kashmiri chilli powder", "1 tsp", 2.5),
                          I("garam", "Garam masala", "½ tsp", 1), I("kasuri", "Kasuri methi, crushed", "1 tsp", 1),
                          I("cream", "Fresh cream (or 2 tbsp milk + 1 tsp butter)", "3 tbsp", 45)])],
         steps=["Soak. Wash the urad and rajma together and soak in plenty of water for 8–10 hours. Drain and "
                "rinse.",
                "Pressure-cook. Cook with 600 ml water and the salt: 1 whistle on high, then 35–40 minutes on low. "
                "Let the pressure drop by itself. A rajma bean must crush completely between two fingers; if not, "
                "cook longer (undercooked rajma upsets the stomach).",
                "Masala. In a heavy pan, melt the butter with the oil on medium-low. Add ginger, garlic and green "
                "chilli for 1 minute without browning, then the tomato puree and kashmiri chilli. Cook 8–10 minutes, "
                "stirring, until thick and the butter shows at the edges.",
                "Simmer. Add the cooked dal with its liquid. Mash about a quarter of it against the pan. Simmer on "
                "the lowest heat for 30–40 minutes, stirring every 5 minutes and adding hot water if it gets too "
                "thick. It should turn creamy and dark.",
                "Finish. Stir in the garam masala, kasuri methi and cream and simmer 2 minutes. Taste for salt."],
         tips=[("Short version", "Simmer 15 minutes instead of 40. It will be good, just less creamy."),
               ("Next day", "It thickens in the fridge. Loosen with hot water and bring it back to a boil.")],
         serve="With jeera rice, tawa naan or phulka."),

    dict(id="kadhi-pakora", title="Kadhi pakora (air-fryer pakoras)", cuisine="Indian", region="Punjab",
         course="main", diet="veg", time="50 min", uses="Stove, air fryer (or kadai)", serving="1 bowl", yield_=2,
         keeps="Eat within 2 hours",
         intro="Tangy curd and besan simmered until silky, with a cumin-methi tadka and onion pakoras soaked in at "
               "the end. The pakoras go in the air fryer, so it stays light.",
         ing=[("Kadhi", [I("curd", "Sour curd", "200 g", 200), I("besan", "Besan", "30 g", 30),
                         I("water", "Water", "600 ml", 0), I("turmeric", "Turmeric", "½ tsp", 1.5),
                         I("chilli", "Red chilli powder", "½ tsp", 1.3), SALT("1 tsp", 6),
                         I("ginger", "Ginger, grated", "½ inch", 4)]),
              ("Tadka", [I("ghee", "Ghee or oil", "1 tbsp", 13), I("cumin", "Cumin", "½ tsp", 1),
                         I("methi_s", "Methi seeds", "¼ tsp", 1), I("hing", "Hing", "a pinch", 0.1),
                         I("redchilli", "Dry red chillies", "2", 1), I("curryleaves", "Curry leaves", "1 sprig", 1, opt=True)]),
              ("Pakoras", [I("besan", "Besan", "60 g", 60), I("onion", "Onion, thinly sliced", "1", 100),
                           I("ajwain", "Ajwain", "¼ tsp", 0.6), I("chilli", "Red chilli powder", "¼ tsp", 0.7),
                           SALT("½ tsp", 3), I("water", "Water", "about 3 tbsp", 0),
                           I("oil", "Oil, for brushing", "2 tsp", 9)])],
         steps=["Batter for the kadhi. Whisk the curd, besan, turmeric, chilli powder and 200 ml of the water until "
                "there are no lumps at all. Add the rest of the water.",
                "Boil, stirring. Pour into a deep pan with the ginger and bring to a boil on medium, stirring all the "
                "time; curd splits if you stop before it boils. Once it boils, lower the heat, add the salt and "
                "simmer uncovered 25–30 minutes, stirring now and then, until it coats a spoon and no longer tastes "
                "of raw besan.",
                "Pakoras. Meanwhile mix the onion with the besan, ajwain, chilli and salt; squeeze so the onion "
                "releases moisture, then add water a spoon at a time to make a thick batter that just holds. Drop "
                "small flattened rounds onto the air-fryer basket lined with an oiled sheet, brush with oil and "
                "air-fry at 190 °C for 10–12 minutes, turning halfway, until crisp.",
                "Tadka. Heat the ghee, add cumin and methi seeds until they darken a shade, then hing, red chillies and "
                "curry leaves for a few seconds. Pour over the kadhi.",
                "Soak. Add the pakoras 5 minutes before serving so they soften but don't fall apart."],
         tips=[("Kadai pakoras", "Deep-fry spoonfuls in hot oil until golden instead of air-frying; tastier but "
                                 "much more oil."),
               ("Not sour enough", "Use curd that has sat out for a few hours, or add a squeeze of lemon at the end.")],
         serve="With plain rice."),

    dict(id="chana-dal-fry", title="Chana dal fry", cuisine="Indian", region="North India", course="main",
         diet="veg", time="40 min (30 soaking)", uses="Pressure cooker, stove", serving="1 bowl", yield_=2,
         keeps="Eat within 2 hours, or cool and refrigerate up to 2 days",
         intro="Chana dal cooked until soft but still in whole grains, then fried with an onion-tomato tadka. Nutty, "
               "filling and a change from toor dal.",
         ing=[("Dal", [I("chanadal", "Chana dal", "100 g", 100), I("turmeric", "Turmeric", "¼ tsp", 0.8),
                       SALT("¾ tsp", 4.5), I("water", "Water", "300 ml", 0)]),
              ("Tadka", [I("ghee", "Ghee or oil", "1 tbsp", 13), I("cumin", "Cumin", "½ tsp", 1),
                         I("hing", "Hing", "a pinch", 0.1), I("onion", "Onion, chopped", "1", 110),
                         I("ginger", "Ginger, grated", "½ inch", 4), I("garlic", "Garlic, grated", "3 cloves", 12),
                         I("greenchilli", "Green chilli, slit", "1", 3), I("tomato", "Tomato, chopped", "1", 100),
                         I("kashmiri", "Kashmiri chilli powder", "½ tsp", 1.3),
                         I("coriander_p", "Coriander powder", "1 tsp", 2), I("garam", "Garam masala", "¼ tsp", 0.5),
                         I("kasuri", "Kasuri methi", "½ tsp", 0.5, opt=True),
                         I("lemon", "Lemon juice", "1 tsp", 5), I("coriander", "Coriander leaves", "1 tbsp", 3)])],
         steps=["Soak. Wash the chana dal and soak 30 minutes. Drain.",
                "Pressure-cook. Cook with 300 ml water, turmeric and salt for 3 whistles on medium. Let the pressure "
                "drop. Each grain should squash easily but still hold its shape.",
                "Tadka. Heat the ghee, add cumin until it sizzles, then hing and the onion. Fry 5–6 minutes until "
                "golden. Add ginger, garlic and green chilli for 1 minute, then the tomato, kashmiri chilli and "
                "coriander powder; cook 4–5 minutes until the tomato is soft and oil shows.",
                "Combine. Add the dal and enough hot water to make it as thick as you like. Simmer 5 minutes. Finish "
                "with garam masala, kasuri methi, lemon and coriander."],
         serve="With phulka, jeera rice or plain rice."),

    dict(id="chicken-keema-matar", title="Chicken keema matar", cuisine="Indian", region="North India",
         course="main", diet="nonveg", time="35 min", uses="Stove", serving="1 plate", yield_=2,
         keeps="Eat within 2 hours, or cool and refrigerate up to 2 days",
         intro="Minced chicken and green peas in a dry onion-tomato masala. Quicker than mutton keema, about 30 g of "
               "protein a serving, and it fills rotis, pav or a lunchbox.",
         ing=[("Keema", [I("mince", "Chicken mince (keema)", "300 g", 300), I("peas", "Green peas, fresh or frozen", "¾ cup", 100),
                         I("oil", "Oil", "1 tbsp", 13.5), I("cumin", "Cumin", "½ tsp", 1),
                         I("onion", "Onions, finely chopped", "2", 220), I("ginger", "Ginger, grated", "1 inch", 8),
                         I("garlic", "Garlic, grated", "5 cloves", 20), I("greenchilli", "Green chillies, chopped", "2", 6),
                         I("tomato", "Tomatoes, finely chopped", "2", 200), I("turmeric", "Turmeric", "¼ tsp", 0.8),
                         I("kashmiri", "Kashmiri chilli powder", "1 tsp", 2.5),
                         I("coriander_p", "Coriander powder", "2 tsp", 4), I("garam", "Garam masala", "½ tsp", 1),
                         SALT("1 tsp", 6), I("curd", "Curd, whisked", "2 tbsp", 30, opt=True),
                         I("coriander", "Coriander leaves", "2 tbsp", 6), I("lemon", "Lemon juice", "1 tsp", 5, opt=True)])],
         steps=["Onions. Heat the oil, add cumin, then the onions. Fry on medium 8–10 minutes until golden brown; this "
                "is where the flavour comes from.",
                "Aromatics. Add ginger, garlic and green chilli and stir 1 minute until the raw smell goes.",
                "Masala. Add the tomatoes, turmeric, kashmiri chilli, coriander powder and salt. Cook 5–6 minutes, "
                "mashing, until the tomatoes melt and oil separates.",
                "Keema. Add the mince on high heat and break it up with the spatula so there are no lumps. Cook "
                "5 minutes until it changes colour, then add the curd (if using) and peas.",
                "Cook through. Cover and cook on low 8–10 minutes, stirring once or twice, until the mince is cooked "
                "through and the liquid has dried to a thick coating. Add a splash of water if it sticks.",
                "Finish. Stir in garam masala, coriander and lemon."],
         tips=[("Keema pav", "Toast buttered pav on the tawa and serve with chopped onion and lemon."),
               ("Lumpy keema", "Break the mince up before it sets; once it has cooked in clumps it stays that way.")],
         serve="With 2 phulkas, pav or rice."),

    dict(id="kadai-paneer", title="Kadai paneer", cuisine="Indian", region="North India", course="main",
         diet="veg", time="30 min", uses="Kadai or deep pan", serving="1 plate", yield_=2, keeps="Eat hot",
         intro="Paneer and capsicum in a thick tomato masala with freshly crushed coriander seeds and red chillies, "
               "the kadai masala that gives the dish its name.",
         ing=[("Kadai masala", [I("coriander_p", "Coriander seeds", "1 tbsp", 5),
                                I("redchilli", "Dry red chillies", "2", 1), I("cumin", "Cumin", "½ tsp", 1)]),
              ("Curry", [I("paneer", "Paneer, 2 cm cubes", "200 g", 200),
                         I("capsicum", "Capsicum, 2 cm squares", "1", 120),
                         I("onion", "Onion (half in petals, half chopped)", "1", 110),
                         I("tomato", "Tomatoes, chopped", "2", 200), I("ginger", "Ginger, grated", "½ inch", 4),
                         I("garlic", "Garlic, grated", "3 cloves", 12), I("oil", "Oil", "1 tbsp", 13.5),
                         I("turmeric", "Turmeric", "¼ tsp", 0.8), I("kashmiri", "Kashmiri chilli powder", "½ tsp", 1.3),
                         I("kasuri", "Kasuri methi", "1 tsp", 1), I("garam", "Garam masala", "¼ tsp", 0.5),
                         SALT("¾ tsp", 4.5), I("coriander", "Coriander leaves", "1 tbsp", 3)])],
         steps=["Kadai masala. Dry-roast the coriander seeds, red chillies and cumin on low for 2 minutes until "
                "fragrant. Cool and crush coarsely in a mixer or with a rolling pin.",
                "Vegetables. Heat 1 tsp of the oil on high and toss the capsicum and onion petals 2 minutes, until "
                "they char lightly but stay crunchy. Take them out.",
                "Base. Add the rest of the oil, the chopped onion, and fry 5 minutes until light golden. Add ginger "
                "and garlic for 1 minute, then the tomatoes, turmeric, kashmiri chilli, salt and two-thirds of the "
                "kadai masala. Cook 6–8 minutes until it turns into a thick masala with oil at the edges.",
                "Paneer. Add 3–4 tbsp water, the paneer and the vegetables. Toss gently for 2 minutes.",
                "Finish. Crush in the kasuri methi, add garam masala and the rest of the kadai masala, and scatter "
                "coriander."],
         tips=[("Soft paneer", "If the paneer is firm, soak the cubes in hot salted water for 10 minutes first.")],
         serve="With phulka, tawa naan or missi roti."),

    dict(id="baingan-bharta", title="Baingan bharta (flame-roasted brinjal)", cuisine="Indian", region="Punjab",
         course="side", diet="veg", time="35 min", uses="Gas flame, stove", serving="1 bowl", yield_=2,
         keeps="Eat within 2 hours",
         intro="A big brinjal charred straight on the gas flame, peeled and mashed into onion, tomato and garlic. "
               "The smokiness is the whole point.",
         ing=[("Bharta", [I("brinjal", "Large bharta brinjal", "1 (about 400 g)", 400),
                          I("oil", "Mustard oil or any oil", "1 tbsp", 13.5), I("cumin", "Cumin", "½ tsp", 1),
                          I("onion", "Onion, finely chopped", "1", 110), I("garlic", "Garlic, chopped", "4 cloves", 16),
                          I("ginger", "Ginger, grated", "½ inch", 4), I("greenchilli", "Green chillies, chopped", "2", 6),
                          I("tomato", "Tomatoes, finely chopped", "2", 200), I("turmeric", "Turmeric", "¼ tsp", 0.8),
                          I("chilli", "Red chilli powder", "½ tsp", 1.3), I("coriander_p", "Coriander powder", "1 tsp", 2),
                          SALT("¾ tsp", 4.5), I("coriander", "Coriander leaves", "2 tbsp", 6)])],
         steps=["Roast. Rub the brinjal with a few drops of oil and prick it in 3–4 places. Set it directly on a "
                "medium gas flame and turn every 2–3 minutes with tongs for 12–15 minutes, until the skin is black "
                "all over and the brinjal collapses; a knife should slide into the thickest part with no resistance.",
                "Peel. Cover it in a bowl for 5 minutes, then peel off the charred skin (wet fingers help), remove "
                "the stem and mash the flesh. A few black flecks are fine.",
                "Masala. Heat the oil (let mustard oil smoke briefly, then cool a moment). Add cumin, then onion; fry "
                "5 minutes until soft and light golden. Add garlic, ginger and green chilli for 1 minute, then "
                "tomatoes and the powders and salt; cook 5–6 minutes until soft.",
                "Combine. Add the mashed brinjal and cook 5 minutes, mashing and stirring. Finish with coriander."],
         tips=[("Electric hob", "Halve the brinjal, brush with oil and air-fry cut side up at 200 °C for 20–25 "
                                "minutes until very soft. It won't be smoky, but it works.")],
         serve="With phulka or missi roti and a bowl of curd."),

    dict(id="jeera-aloo", title="Jeera aloo", cuisine="Indian", region="North India", course="side", diet="veg",
         time="25 min (with cooker)", uses="Pressure cooker, tawa or pan", serving="1 bowl", yield_=2,
         keeps="Eat within 2 hours",
         intro="Boiled potatoes tossed in plenty of cumin, chilli and amchur until the edges crisp. Ten minutes once "
               "the potatoes are boiled and cooled.",
         ing=[("Aloo", [I("potato", "Potatoes", "3 medium", 450), I("ghee", "Ghee or oil", "1 tbsp", 13),
                        I("cumin", "Cumin", "1 tsp", 2), I("greenchilli", "Green chillies, slit", "2", 6),
                        I("ginger", "Ginger, grated", "½ inch", 4), I("turmeric", "Turmeric", "¼ tsp", 0.8),
                        I("chilli", "Red chilli powder", "½ tsp", 1.3), I("coriander_p", "Coriander powder", "1 tsp", 2),
                        I("amchur", "Amchur", "½ tsp", 1), SALT("¾ tsp", 4.5),
                        I("coriander", "Coriander leaves", "2 tbsp", 6)])],
         steps=["Boil. Pressure-cook the whole potatoes in water for 3 whistles on medium. Drain, cool completely "
                "(at least 15 minutes), peel and cut into 2 cm cubes. Warm potatoes crumble.",
                "Tadka. Heat the ghee on medium, add the cumin and let it sizzle and darken a shade. Add green "
                "chillies and ginger for 30 seconds.",
                "Toss. Add the potatoes, turmeric, chilli, coriander powder and salt. Toss and leave them alone for a "
                "minute at a time so the edges brown, 5–6 minutes in all.",
                "Finish. Sprinkle amchur and coriander and toss once more."],
         serve="With puri, phulka or dal and rice."),

    # ------------------------------------------------------------------ soup
    dict(id="tomato-rasam", title="Tomato rasam", cuisine="Indian", region="South Indian", course="soup",
         diet="veg", time="30 min", uses="Pressure cooker, stove", serving="1 bowl", yield_=2,
         keeps="Eat within 2 hours",
         intro="Thin, peppery, sour tomato rasam with a little toor dal. Drink it from a cup or pour it over rice.",
         ing=[("Rasam", [I("toor", "Toor dal", "30 g", 30), I("tomato", "Ripe tomatoes", "2", 200),
                         I("tamarind", "Tamarind", "small lime-sized piece", 8),
                         I("garlic", "Garlic, crushed", "4 cloves", 16),
                         I("pepper", "Black pepper, coarsely crushed", "½ tsp", 1.2),
                         I("cumin", "Cumin, coarsely crushed", "½ tsp", 1),
                         I("rasampowder", "Rasam powder", "2 tsp", 5), I("turmeric", "Turmeric", "¼ tsp", 0.8),
                         I("jaggery", "Jaggery", "a small piece", 3), SALT("1 tsp", 6),
                         I("water", "Water", "about 600 ml", 0), I("coriander", "Coriander leaves", "2 tbsp", 6)]),
              ("Tadka", [I("ghee", "Ghee", "1 tsp", 4.7), I("mustard", "Mustard seeds", "½ tsp", 1.5),
                         I("hing", "Hing", "a pinch", 0.1), I("redchilli", "Dry red chilli", "1", 0.5),
                         I("curryleaves", "Curry leaves", "1 sprig", 1)])],
         steps=["Dal. Pressure-cook the toor dal with 150 ml water and the turmeric for 3–4 whistles until mushy. "
                "Mash well.",
                "Tamarind. Soak the tamarind in 200 ml warm water for 10 minutes, squeeze and strain the water.",
                "Boil. In a pan, crush the tomatoes with your hands into the tamarind water. Add garlic, pepper, "
                "cumin, rasam powder, jaggery and salt and boil 8–10 minutes until the raw tamarind smell is gone "
                "and the tomatoes are soft.",
                "Froth, don't boil. Add the mashed dal and about 250 ml water. Heat on medium until it rises and "
                "froths at the top, then turn off at once. Boiling it hard after this makes rasam bitter and flat.",
                "Tadka. Heat the ghee, crackle the mustard seeds, add hing, red chilli and curry leaves and pour over. "
                "Add coriander and keep covered 5 minutes before serving."],
         tips=[("Cold or cough", "Double the pepper and garlic.")],
         serve="Over hot rice with a spoon of ghee, or as a soup."),

    # ------------------------------------------------------------------ breakfast
    dict(id="instant-rava-idli", title="Instant rava idli", cuisine="Indian", region="Karnataka",
         course="breakfast", diet="veg", time="35 min", uses="Pressure cooker or idli steamer", serving="4 idlis",
         yield_=2, keeps="Eat hot",
         intro="Soft idlis from roasted rava and curd with no grinding or fermenting. Steamed in idli plates or "
               "small steel bowls inside the pressure cooker.",
         ing=[("Batter", [I("rava", "Rava (sooji), coarse", "120 g", 120), I("ghee", "Ghee, for roasting", "1 tsp", 4.7),
                          I("curd", "Curd", "150 g", 150), I("water", "Water", "60–80 ml", 0), SALT("¾ tsp", 4.5),
                          I("carrot", "Carrot, grated", "¼", 30, opt=True), I("coriander", "Coriander leaves", "1 tbsp", 3),
                          I("bakingsoda", "Baking soda (or 1 tsp Eno)", "¼ tsp", 1.2)]),
              ("Tadka", [I("oil", "Oil", "1 tsp", 4.5), I("mustard", "Mustard seeds", "½ tsp", 1.5),
                         I("chanadal", "Chana dal", "1 tsp", 4), I("curryleaves", "Curry leaves", "1 sprig", 1),
                         I("greenchilli", "Green chilli, chopped", "1", 3), I("ginger", "Ginger, grated", "½ inch", 3),
                         I("cashews", "Cashews, broken", "6", 6, opt=True)])],
         steps=["Roast. Roast the rava in the ghee on low for 4–5 minutes, stirring, until it smells nutty but is "
                "still white. Cool on a plate.",
                "Tadka. Heat the oil, crackle the mustard seeds, then fry chana dal and cashews until golden; add "
                "curry leaves, green chilli and ginger for a few seconds. Mix into the rava.",
                "Batter. Add the curd, salt, carrot and coriander and enough water to make a thick batter that drops "
                "slowly off a spoon. Rest 15 minutes; the rava swells, so add a spoon or two more water if it gets "
                "too thick.",
                "Steam setup. Put 2 cm of water in the pressure cooker and heat it. Grease idli plates or small steel "
                "bowls.",
                "Soda last. Stir the baking soda (or Eno) into the batter with 1 tsp water; it turns frothy. Fill the "
                "moulds three-quarters full right away.",
                "Steam. Close the cooker without the whistle and steam on medium for 10–12 minutes, until a "
                "toothpick comes out clean. Rest 3 minutes, then run a wet spoon round the edge to unmould."],
         serve="With coconut chutney, tomato-onion chutney or sambar."),

    # ------------------------------------------------------------------ sweets
    dict(id="rice-kheer", title="Rice kheer", cuisine="Indian", region="", course="sweet", diet="veg",
         time="50 min", uses="Heavy-bottomed pan", serving="1 bowl", yield_=4,
         keeps="Eat warm, or chill and keep in the fridge up to 2 days",
         intro="A little rice simmered slowly in milk until the milk thickens and turns creamy, with cardamom and "
               "nuts. No condensed milk, no cream.",
         ing=[("Kheer", [I("milk", "Full-fat milk", "1 L", 1030), I("rice", "Rice (any short-grain or sona masoori)", "40 g", 40),
                         I("sugar", "Sugar", "60 g", 60, "add at the end"), I("cardamom", "Green cardamom, crushed", "4 pods", 1),
                         I("almonds", "Almonds, sliced", "10", 12), I("cashews", "Cashews, broken", "8", 8, opt=True),
                         I("raisins", "Raisins", "1 tbsp", 10, opt=True),
                         I("saffron", "Saffron", "a few strands", 0.1, opt=True)])],
         steps=["Rice. Wash the rice and soak it 20 minutes. Drain and lightly crush it with your fingers; broken "
                "grains thicken the milk faster.",
                "Milk. Bring the milk to a boil in a wide heavy pan, rinsed with water first to stop sticking.",
                "Simmer. Add the rice and simmer on low, uncovered, for 35–40 minutes. Scrape the bottom and sides "
                "every few minutes so it doesn't catch. It's ready when the rice is completely soft and the milk has "
                "reduced by about a third and coats the spoon.",
                "Sweeten. Add the sugar (added earlier, it stops the rice from softening), cardamom, nuts, raisins "
                "and saffron, and simmer 5 minutes more.",
                "Rest. It thickens a lot as it cools. Serve warm, or chill it."],
         tips=[("Jaggery kheer", "Use 70 g grated jaggery, but only after the kheer is off the heat and has cooled "
                                 "for 5 minutes, or the milk will split.")]),

    dict(id="gajar-halwa", title="Gajar ka halwa", cuisine="Indian", region="North India", course="sweet",
         diet="veg", time="55 min", uses="Heavy kadai or pan", serving="1 small bowl", yield_=4,
         keeps="Fridge up to 4 days; warm before eating",
         intro="Grated carrots cooked down in milk and ghee until thick and glossy. Best in winter, when the "
               "red Delhi carrots are in the market.",
         ing=[("Halwa", [I("carrot", "Carrots, red if you can get them, finely grated", "500 g", 500),
                         I("ghee", "Ghee", "2 tbsp", 26), I("milk", "Full-fat milk", "500 ml", 515),
                         I("sugar", "Sugar", "80 g", 80, "or to taste"),
                         I("cardamom", "Cardamom, powdered", "4 pods", 1),
                         I("cashews", "Cashews, chopped", "10", 10), I("almonds", "Almonds, sliced", "8", 10),
                         I("raisins", "Raisins", "1 tbsp", 10, opt=True)])],
         steps=["Sauté. Heat 1 tbsp ghee in a heavy kadai and cook the grated carrots on medium for 8–10 minutes, "
                "stirring, until they soften and smell sweet.",
                "Milk. Add the milk, bring to a boil and cook on medium, stirring every few minutes, for 25–30 "
                "minutes until almost all the milk has been absorbed.",
                "Sugar. Add the sugar. It melts and makes the halwa wet again; keep cooking and stirring for "
                "8–10 minutes until it's dry and starts to leave the sides of the pan.",
                "Ghee and nuts. Fry the nuts and raisins in the remaining ghee for a minute, then stir them into the "
                "halwa with the cardamom. Cook 2 minutes more until glossy."],
         tips=[("Faster", "Pressure-cook the carrots with 150 ml milk for 1 whistle, then cook off the liquid with "
                          "the rest of the milk; saves about 15 minutes."),
               ("Less sweet", "60 g sugar is enough with sweet winter carrots.")]),

    # ------------------------------------------------------------------ North Karnataka street food
    dict(id="girmit", title="Girmit (Hubballi-Dharwad masala puffed rice)", cuisine="Indian", region="North Karnataka",
         course="snack", diet="veg", time="20 min", uses="1 burner and a pan", serving="1 plate", yield_=2,
         keeps="Mix just before eating, or the puffed rice turns soggy",
         intro="Girmit (girmitt, mandakki) is puffed rice coated in a spicy, sweet-sour onion-tomato gojju, then topped "
               "with putani powder, raw onion and sev. Usually eaten with mirchi bajji and chai.",
         ing=[("Gojju", [I("oil", "Cooking oil", "2 tbsp", 27), I("mustard", "Mustard seeds", "½ tsp", 1.5),
                         I("cumin", "Cumin seeds", "½ tsp", 1), I("hing", "Hing", "1 pinch", 0.2),
                         I("curryleaves", "Curry leaves", "10", 1),
                         I("greenchilli", "Green chillies, slit", "3", 9, "adjust to taste"),
                         I("onion", "Onion, finely chopped", "1 medium", 100),
                         I("tomato", "Tomato, finely chopped", "1 medium", 90),
                         I("turmeric", "Turmeric", "¼ tsp", 1), I("chilli", "Red chilli powder", "1 tsp", 3),
                         I("tamarind", "Tamarind, soaked in 100 ml warm water", "10 g", 10),
                         I("jaggery", "Jaggery", "2 tsp", 10), SALT("¾ tsp", 4)]),
              ("To mix", [I("puffedrice", "Puffed rice (mandakki)", "100 g", 100),
                          I("rchana", "Roasted chana (putani), powdered", "3 tbsp", 25)]),
              ("To top", [I("onion", "Onion, finely chopped (raw)", "½ medium", 50),
                          I("tomato", "Tomato, finely chopped (raw)", "½ medium", 45),
                          I("coriander", "Coriander leaves, chopped", "2 tbsp", 6),
                          I("sev", "Sev or farsan", "40 g", 40),
                          I("peanuts", "Peanuts, roasted", "2 tbsp", 20, opt=True),
                          I("lemon", "Lemon", "½", 20, opt=True)])],
         steps=["Get ready. Soak the tamarind in 100 ml warm water for 10 minutes and squeeze out the pulp. Grind the "
                "putani to a powder. Chop the onion, tomato and coriander, keeping the raw toppings aside.",
                "Temper. Heat the oil on medium. Add the mustard; when it splutters add cumin, hing, curry leaves and "
                "green chillies for 20 seconds.",
                "Onion and tomato. Fry the onion 3–4 minutes until soft, then add the tomato, turmeric, chilli powder "
                "and salt and cook 3 minutes until mushy.",
                "Gojju. Add the tamarind water and jaggery. Simmer 4–5 minutes until thick and the oil shows at the "
                "edges. Taste: it should be strong, since the puffed rice dilutes it. Cool for 5 minutes.",
                "Mix. In a wide bowl, toss the puffed rice with the gojju, a spoon at a time, until evenly coated. "
                "Add the putani powder and toss again. Do not wash or soak the puffed rice.",
                "Serve at once, topped with raw onion, tomato, coriander, sev, peanuts and a squeeze of lemon."],
         tips=[("Make ahead", "The gojju keeps 4–5 days in the fridge in a clean, dry box. Then a plate of girmit takes "
                              "5 minutes."),
               ("Soft puffed rice", "If it has gone limp, dry-roast it on low for 2 minutes and cool before mixing.")]),

    # ------------------------------------------------------------------ quick sweet toast
    dict(id="choco-peanut-banana-crunch-toast", title="Choco-peanut banana crunch toast (air fryer, no egg)",
         cuisine="Continental", region="", course="snack", diet="veg", time="10 min", uses="Air fryer and a small bowl",
         serving="2 slices", yield_=1, keeps="Eat warm; the spread keeps 3 days in a closed box in the fridge",
         intro="A homemade milky chocolate spread (milk powder, cocoa, peanut butter and butter) instead of buying "
               "Nutella, spread on bread, topped with banana, muesli and peanuts and air-fried until crisp. Sugar "
               "and a pinch of salt take the bitter edge off plain peanut butter.",
         ing=[("Spread", [I("butter", "Butter, soft", "1 tbsp", 14), I("peanutbutter", "Peanut butter", "1 tbsp", 16),
                          I("cocoa", "Cocoa powder, unsweetened", "2 tsp", 4),
                          I("milkpowder", "Milk powder", "2 tbsp", 16),
                          I("sugar", "Sugar (or powdered jaggery)", "1 tbsp", 12, "add more if still bitter"),
                          I("water", "Hot water", "2 tsp", 10), SALT("1 pinch", 0.3),
                          I("cardamom", "Elaichi or cinnamon powder", "1 pinch", 0.2, opt=True)]),
              ("Toast", [I("bread", "Bread", "2 slices", 56),
                         I("banana", "Banana, sliced into coins", "1 small", 80),
                         I("muesli", "Muesli or seed mix (with kishmish)", "2 tbsp", 15),
                         I("peanuts", "Peanuts, roasted and crushed", "1 tbsp", 10, opt=True)])],
         steps=["Preheat. Set the air fryer to 170°C for 3 minutes.",
                "Spread. Mix the butter, peanut butter, cocoa, milk powder, sugar, salt and elaichi. Add the hot "
                "water a little at a time and stir until smooth and spreadable. Taste and add sugar if it is bitter.",
                "Top. Spread it thickly on both slices, lay the banana coins on top, then press on the muesli and "
                "peanuts so they stick.",
                "Air fry. 4–5 minutes at 170°C until the edges are crisp and the banana is soft. Check after 3 "
                "minutes: the sugar and kishmish burn quickly.",
                "Rest 1 minute so the topping turns crunchy, then eat."],
         var=["Cheesecake-style: crumble 30 g paneer with 1 tsp sugar and a pinch of elaichi, spread it on the bread "
              "first, then the chocolate spread on top (about 5 g more protein).",
              "No air fryer: eat the spread on plain or tawa-toasted bread with banana.",
              "Sandwich maker: put the spread and banana between two slices and toast 3–4 minutes."],
         tips=[("Jaggery", "Crush it to a fine powder first, or the spread turns grainy."),
               ("Make extra spread", "Make 4× the spread for 4 days of toast; loosen with a few drops of hot water "
                                     "after the fridge.")]),

    # ------------------------------------------------------------------ soya in makhani gravy
    dict(id="soya-butter-masala", title="Air-fried soya butter masala", cuisine="Indian", region="Punjab",
         course="main", diet="veg", time="40 min", uses="Air fryer, 2 burners and a mixer", serving="1 bowl",
         yield_=2, keeps="Eat hot, or cool and refrigerate up to 2 days",
         intro="Soya chunks boiled, squeezed and air-fried until chewy like tikka, then simmered in a smooth makhani "
               "gravy made creamy with milk powder and peanuts instead of cream and cashews. About 3 times the "
               "protein of paneer for the same weight.",
         ing=[("Soya", [I("soya", "Soya chunks", "60 g", 60), SALT("½ tsp (for boiling)", 1),
                        I("kashmiri", "Kashmiri chilli powder", "½ tsp", 1.25),
                        I("oil", "Oil", "1 tsp", 4.5)]),
              ("Gravy", [I("butter", "Butter", "2 tbsp", 28), I("oil", "Oil", "1 tsp", 4.5),
                         I("cardamom", "Cardamom pod, cracked", "1", 0.5),
                         I("onion", "Onion, chopped", "1 medium", 110), I("ginger", "Ginger, chopped", "1 tbsp", 8),
                         I("garlic", "Garlic cloves", "4", 16), I("tomato", "Tomatoes, chopped", "3 medium", 300),
                         I("peanuts", "Peanuts", "1 tbsp", 9), SALT("¾ tsp", 4.5),
                         I("kashmiri", "Kashmiri chilli powder", "1½ tsp", 3.75),
                         I("turmeric", "Turmeric", "¼ tsp", 0.75),
                         I("coriander_p", "Coriander powder", "1 tsp", 2.5)]),
              ("Creamy finish", [I("milkpowder", "Milk powder", "3 tbsp", 24),
                                 I("water", "Warm water", "200 ml", 0), I("sugar", "Sugar", "1 tsp", 4),
                                 I("garam", "Garam masala", "½ tsp", 1),
                                 I("kasuri", "Kasuri methi", "1 tsp", 1, opt=True),
                                 I("cheese", "Cheese slice", "1", 20, opt=True)])],
         steps=["Boil the soya. Bring about 750 ml water to a boil with the boiling salt. Add the soya chunks, boil "
                "5 minutes, then turn off and let them sit 5 more. Drain, rinse in cold water and squeeze each handful "
                "hard; squeezing well is what lets them soak up the gravy later.",
                "Air fry the soya. Toss with ½ tsp Kashmiri chilli, a pinch of salt, a pinch of turmeric and 1 tsp "
                "oil, then air fry 8 minutes at 180°C, shaking halfway. The chewy, tikka-like edges are what make it "
                "compete with paneer.",
                "Fry the onion. While the soya cooks, heat 1 tbsp butter with 1 tsp oil in a pan on medium. Add the "
                "cardamom, then the onion, ginger and garlic, and fry 5 minutes until golden.",
                "Tomatoes. Add the tomatoes, peanuts and ¾ tsp salt. Cover and cook 7 minutes until completely mushy.",
                "Grind. Cool 3 minutes, take out the cardamom skin, and grind to a very smooth paste with 100 ml of "
                "the warm water.",
                "Cook the masala. Return the paste to the pan with the remaining 1 tbsp butter. Add the Kashmiri "
                "chilli, turmeric and coriander powder and cook 5 minutes, stirring, until it thickens and butter "
                "shines at the edges.",
                "Make it creamy. Whisk the milk powder into the remaining 100 ml warm water until there are no lumps. "
                "On low heat, stir it in with the sugar and garam masala, crush in the kasuri methi between your "
                "palms, and simmer 2 minutes without a hard boil.",
                "Add the soya. Simmer 4 minutes so it soaks up the gravy; add a splash of water if it gets too thick.",
                "Finish. Tear in the cheese slice if using and stir until it melts. Serve hot."],
         var=["With paneer: add 100 g paneer cubes with the soya in the last step for a mixed version."],
         tips=[("Batch the base ×3", "Make 3 times the onion-tomato base (9 tomatoes, 3 onions, 3-inch ginger, 12 "
                                     "garlic, 3 tbsp peanuts, 2 cardamom, 1½ tbsp butter, 2 tsp oil, 1½ tsp salt, "
                                     "100 ml water) in the 5 L cooker: fry the onions 5 minutes, then 2 whistles on "
                                     "medium. Grind, use one-third tonight, and keep the rest in 2 jars: 3 days in "
                                     "the fridge or about a month frozen. Add spices, milk powder and butter only "
                                     "when you cook each portion."),
               ("Day 2 and day 3", "Use the saved base for paneer butter masala, then makhani pasta or the sauce "
                                   "for air-fryer bread pizza, so no dish repeats."),
               ("Two people, two burners", "Burner 1 boils the soya, then makes the missi rotis; burner 2 runs the "
                                           "cooker and the gravy; the air fryer crisps the soya. Knead the roti dough "
                                           "while the cooker whistles.")],
         serve="With missi roti or phulka, onion slices and lemon."),
    # ------------------------------------------------------------------ restaurant biryani
    dict(id="meghana-boneless-chicken-biryani", title="Meghana-style boneless chicken biryani (double masala)",
         cuisine="Indian", region="Bengaluru (Andhra style)", course="main", diet="nonveg",
         time="1 h 50 min (plus 1 h 15 min prep the night before)",
         uses="2 burners, mixer, kadai, heavy 5 L pot, iron tawa", serving="1 big plate", yield_=4,
         keeps="Eat within 2 hours, or refrigerate within 1 hour and reheat steaming hot",
         intro="The Bengaluru Andhra-restaurant biryani: crisp, egg-coated fried boneless chicken tossed in a fiery "
               "curry-leaf and black-pepper tadka, sitting on basmati that has steamed over a green-chilli, mint and "
               "browned-onion masala. That is the double masala: one inside the rice, one on the chicken. Spicy, "
               "very aromatic, and written for two burners so the other two stay free for a second biryani.",
         ing=[("Fresh biryani powder (makes about 3 tbsp)",
               [I("fennel", "Fennel seeds", "1 tbsp", 6), I("shahijeera", "Shahjeera", "1 tsp", 2),
                I("pepper", "Black peppercorns", "1 tsp", 3), I("cardamom", "Green cardamom", "8", 2),
                I("wholespice", "Black cardamom", "1", 1), I("wholespice", "Cloves", "8", 1),
                I("wholespice", "Cinnamon, 1-inch pieces", "2", 2), I("wholespice", "Star anise", "2", 1),
                I("wholespice", "Marathi moggu (kapok buds)", "2", 0.5),
                I("wholespice", "Mace (javitri) blades", "2", 0.5), I("wholespice", "Nutmeg", "¼", 1.5),
                I("wholespice", "Bay leaf", "1", 0.2)]),
              ("Pastes", [I("ginger", "Ginger", "50 g", 50), I("garlic", "Peeled garlic", "50 g", 50),
                          I("oil", "Oil (for the ginger-garlic paste)", "1 tbsp", 13.5),
                          I("greenchilli", "Hot green chillies", "12", 60, "8 for one notch milder"),
                          I("mint", "Mint leaves", "25 g", 25), I("coriander", "Coriander with tender stems", "25 g", 25),
                          I("lemon", "Lemon juice", "2 tsp", 10)]),
              ("Chicken", [I("chickenbl", "Boneless chicken thigh (or breast)", "900 g", 900, "1½-inch cubes"),
                           SALT("1¼ tsp", 7.5), I("chilli", "Guntur (spicy) red chilli powder", "2 tsp", 5),
                           I("kashmiri", "Kashmiri chilli powder", "2 tsp", 5), I("turmeric", "Turmeric", "¼ tsp", 0.75),
                           I("cumin_p", "Cumin powder", "½ tsp", 1.2), I("curd", "Thick curd", "4 tbsp", 60),
                           I("lemon", "Lemon juice", "1 tbsp", 15),
                           I("eggs", "Egg, for the coating", "1", 50, "added just before frying"),
                           I("cornflour", "Cornflour", "5 tbsp", 40), I("maida", "Maida", "3 tbsp", 25),
                           I("oil", "Oil for deep-frying", "4 cm deep in the kadai", 60, "about 60 ml is absorbed")]),
              ("Birista", [I("onion", "Large onions, thinly sliced", "3 (about 500 g)", 500),
                           I("oil", "Oil for frying", "300 ml", 50, "strain and keep: this is the birista oil")]),
              ("Masala (double masala, part 1)",
               [I("oil", "Birista oil", "3 tbsp", 40), I("ghee", "Ghee", "1 tbsp", 13),
                I("wholespice", "Bay leaf, 1-inch cinnamon, 4 cloves, 4 cardamom, 1 star anise, 1 marathi moggu",
                  "1 set", 4),
                I("shahijeera", "Shahjeera", "½ tsp", 1), I("onion", "Large onion, finely chopped", "1 (150 g)", 150),
                I("tomato", "Tomatoes, chopped", "2 medium (200 g)", 200), SALT("1½ tsp", 9),
                I("chilli", "Guntur chilli powder", "2 tsp", 5), I("kashmiri", "Kashmiri chilli powder", "2 tsp", 5),
                I("turmeric", "Turmeric", "¼ tsp", 0.75), I("coriander_p", "Coriander powder", "2 tsp", 4),
                I("curd", "Thick curd, whisked", "150 g", 150), I("kasuri", "Kasuri methi", "2 tsp", 1),
                I("water", "Hot water", "200 ml", 0), I("lemon", "Lemon juice", "2 tsp", 10)]),
              ("Andhra fry tadka (double masala, part 2)",
               [I("oil", "Oil from frying the chicken", "3 tbsp", 40), I("curryleaves", "Curry leaves", "2 sprigs", 4),
                I("greenchilli", "Green chillies, slit", "6", 30),
                I("pepper", "Black pepper, coarsely crushed", "1 tsp", 2.5),
                I("chilli", "Guntur chilli powder", "1 tsp", 2.5), I("lemon", "Lemon juice", "1 tbsp", 15),
                I("coriander", "Coriander leaves, chopped", "2 tbsp", 4)]),
              ("Rice", [I("basmati", "Aged basmati rice", "500 g", 500), I("water", "Water for boiling", "5 L", 0),
                        I("salt", "Salt for the water", "3 tbsp", 54),
                        I("wholespice", "2 bay leaves, 4 cardamom, 4 cloves, 1 star anise", "1 set", 3),
                        I("shahijeera", "Shahjeera", "½ tsp", 1), I("oil", "Oil", "1 tbsp", 13.5),
                        I("lemon", "Lemon", "½", 0, "juiced into the water")]),
              ("Layering and dum", [I("ghee", "Ghee", "3 tbsp", 39), I("mint", "Mint leaves", "½ cup", 8),
                                    I("coriander", "Coriander leaves", "½ cup", 8),
                                    I("saffron", "Saffron", "a big pinch (about 20 strands)", 0.1),
                                    I("milk", "Warm milk", "5 tbsp", 75),
                                    I("kewra", "Kewra water", "4 drops", 0, opt=True)]),
              ("Raita", [I("curd", "Thick curd", "250 g", 250), I("onion", "Onion, finely chopped", "½ medium", 60),
                         I("cucumber", "Cucumber, finely chopped", "½", 100),
                         I("greenchilli", "Green chilli, finely chopped", "1", 5),
                         I("mint", "Mint and coriander, chopped", "2 tbsp", 4), SALT("½ tsp", 3),
                         I("cumin_p", "Roasted cumin powder", "¼ tsp", 0.6)])],
         steps=["Night before: biryani powder. In a dry pan on low, roast all the powder spices for 2 minutes, stirring, "
                "until fragrant and the fennel is one shade darker. Tip onto a plate, cool 3 minutes, then grind fine. "
                "Jar it.",
                "Night before: pastes. Grind the ginger and garlic with 1 tbsp oil, a pinch of salt and 2 tbsp water "
                "(about 4 tbsp of paste). Separately grind the 12 chillies, mint leaves (no stems), coriander, lemon "
                "juice and 2 tbsp water into a smooth, bright green paste (about 8 tbsp).",
                "Night before: marinate. Pat the chicken dry and cut 1½-inch cubes. Mix in the salt, both chilli "
                "powders, turmeric, cumin, 1½ tsp biryani powder, 1½ tbsp ginger-garlic paste, 3 tbsp green paste, "
                "lemon juice and curd. Massage 1 minute, cover and refrigerate 8–20 hours (at least 1 hour). Don't "
                "add the egg or flours yet.",
                "Night before: birista. Slice the onions 2–3 mm thin with the grain and spread them to dry 10 minutes. "
                "Heat 300 ml oil in a wide kadai, add the onions and fry, stirring every minute: light gold at about "
                "10 minutes (turn to medium), deep golden-brown at 16–20. Lift out at once; they keep darkening. "
                "Spread to crisp, then store airtight. Strain the oil into a clean jar: this birista oil is veg.",
                "Cook day, 0:00. Wash the rice gently 3–4 times and soak it 45–60 minutes. Soak the saffron in "
                "4 tbsp warm milk. Chop the masala onion finely and the tomatoes, whisk 150 g curd, crush 3 tbsp "
                "birista, slit 6 chillies, crush 1 tsp pepper.",
                "0:15, burner 1: temper. In the heavy 5 L pot, heat 3 tbsp birista oil and 1 tbsp ghee on medium. "
                "Add the masala whole spices and shahjeera for 30 seconds until they swell. Add the onion and fry "
                "10 minutes, stirring every minute, until golden-brown at the edges.",
                "0:20, burner 2: heat the frying oil. Pour the leftover birista oil into the kadai and top up with "
                "fresh oil to 4 cm deep; heat on medium. Mix the egg, cornflour and maida into the chicken until "
                "every piece is tacky with no wet pool (add 1 tbsp cornflour if it's runny).",
                "0:26, burner 1: pastes. Add 2 tbsp ginger-garlic paste for 2 minutes, then all the remaining green "
                "paste for 3 minutes, until it darkens slightly and oil shows at the edges.",
                "0:28, burner 2: fry the chicken. The oil is ready (about 170 °C) when a pinch of coating rises with "
                "brisk bubbles in 2–3 seconds. Fry 8–10 pieces at a time for 5–6 minutes, turning once, until deep "
                "golden and crisp. Cut the biggest piece of the first batch: it must be white right through. Drain on "
                "a rack or paper. Four batches, done by about 0:52.",
                "0:31, burner 1: tomatoes and powders. Add the tomatoes, 1½ tsp salt, both chilli powders, turmeric, "
                "coriander powder and 2 tsp biryani powder with a splash of water. Cover and cook 7 minutes on "
                "medium-low, stirring twice, until the tomatoes mash.",
                "0:38, burner 1: curd. Turn the flame to lowest, wait 30 seconds, then stir in the whisked curd "
                "steadily so it doesn't split. Cook 5 minutes on medium until oil begins to separate.",
                "0:44, burner 1: finish the masala. Crush in the kasuri methi, add the crushed birista and 200 ml hot "
                "water and simmer 5 minutes to a thick, pourable gravy with red oil on top. Off the heat, stir in "
                "2 tsp lemon juice. Taste: it should be saltier and spicier than you'd eat it, because the rice "
                "takes it up. Spoon 4 tbsp into a cup for the tadka. Move the pot off the burner.",
                "0:50, burner 1: rice water. Bring 5 L water to a rolling boil with the salt for the water, the rice "
                "whole spices, shahjeera, 1 tbsp oil, the lemon juice and a few mint leaves, lid on (12–15 minutes).",
                "0:53, burner 2: Andhra fry tadka. Turn off burner 2 and move the hot kadai safely to the back. In a "
                "small pan on medium, heat 3 tbsp of the frying oil with the curry leaves and slit chillies for "
                "1 minute until they blister. On low, add the crushed pepper and 1 tsp Guntur chilli for 10 seconds, "
                "then the 4 tbsp masala and ½ tsp biryani powder for 1 minute. Add all the chicken and toss 2 minutes "
                "until glossy. Off the heat, add 1 tbsp lemon juice and 2 tbsp coriander.",
                "0:58, burner 2: heat the masala pot until it bubbles all over (3 minutes). If it has turned into a "
                "thick paste, add 3–4 tbsp hot water: it must be a loose, bubbling gravy to steam the rice. Then turn "
                "to lowest.",
                "1:03, burner 1: boil the rice. Drain the soaked rice into the rolling water, stir once gently and boil "
                "uncovered 5–6 minutes. Test from 4 minutes: about double its length, soft outside with a firm white "
                "core, and it presses into 2–3 pieces (70–75% cooked). Drain at once; don't rinse.",
                "1:09: layer (burner 2 on lowest). Spread half the rice over the masala without pressing. Sprinkle "
                "half the birista, half the mint and coriander, ¼ tsp biryani powder, 2 tbsp saffron milk and 1 tbsp "
                "ghee. Add the rest of the rice, then all the chicken with its tadka, the rest of the birista and "
                "herbs, 2 tbsp saffron milk, 2 tbsp ghee and the kewra. Put the iron tawa on burner 1 to preheat.",
                "1:15: seal and steam. Cover tightly with foil, crimp it round the rim, put the lid on and a weight on "
                "top. Burner 2 on high for 3 minutes, until you hear a steady sizzle and the lid is too hot to touch. "
                "If you use the 5 L cooker body, never lock the pressure lid.",
                "1:18: dum. Move the pot onto the hot tawa on burner 1, flame on lowest, for 18 minutes. Turn off "
                "burner 2. Make the raita meanwhile: whisk the curd with a splash of cold water and mix in everything "
                "else. Chill it.",
                "1:36: rest. Turn off and leave it sealed 12 minutes; opening early gives broken, wet rice.",
                "1:48: serve. Open the foil away from your face. With a flat spatula, go down the side to the bottom "
                "and lift, so every plate gets chicken, white and saffron rice and masala rice. Serve with the raita, "
                "onion rings and lemon."],
         var=["Andhra egg on the side: boil 4 eggs 10 minutes during the dum, peel, slash, and roast 2 minutes in "
              "1 tsp of the chicken oil with a pinch of chilli powder and salt.",
              "Restaurant colour: dissolve a pinch of orange food colour in 1 tbsp milk and drizzle it in patches on "
              "the top layer with the saffron milk."],
         tips=[("Two-burner plan", "Burner 1 makes the masala, boils the rice, then holds the tawa for dum. Burner 2 "
                                   "fries the chicken, then the tadka, then heats and steams the pot. The other two "
                                   "burners stay free for a second biryani: seal that pot around 1:15 too and both "
                                   "open together."),
               ("Cooking a veg biryani alongside", "The birista and its strained oil are veg, so the veg pot can share "
                                                   "them; take its share before any chicken is near. Never use the "
                                                   "chicken-frying oil, the tadka pan or the same spoons for the veg "
                                                   "pot."),
               ("Frozen chicken", "Marinating frozen chicken in the fridge overnight is fine, but before coating "
                                  "press the thickest piece: it must be soft right through with no ice. If not, "
                                  "seal it in a bag and sit it in cold water, changing the water every 30 minutes; "
                                  "never thaw on the counter and never fry icy pieces. Thawed chicken leaks water, so "
                                  "pour off the pool of liquid and add 1–2 tbsp extra cornflour until the coating is "
                                  "tacky. Cook within about 24 hours of marinating; don't refreeze it raw."),
               ("Heat level", "This is Meghana-level hot. For one notch milder, use 8 chillies in the green paste and "
                              "leave the Guntur chilli out of the tadka."),
               ("Slow in the kitchen?", "Everything marked night before keeps overnight: chicken and pastes in the "
                                        "fridge, birista airtight on the counter. Buying peeled garlic saves 10 "
                                        "minutes.")],
         serve="With raita, onion rings and lemon wedges. Double the raita if the paneer table wants some too."),
]

# Free versions of these dishes published online by the cookbook authors (or their publishers) and by well-known
# Indian recipe sites. Shown under "Recipe review and sources" so you can compare methods. Links only: no text
# from these pages is copied into the app.
CHECKED = "2026-12-02"
LINKS = {
    "meghana-boneless-chicken-biryani": [
        ("My Food Story: Boneless chicken biryani, Meghana style", "https://myfoodstory.com/boneless-chicken-biryani/",
         "Fried boneless chicken folded into a chicken gravy, layered over a separate rice gravy; dum on a tawa."),
        ("Swasthi: Andhra chicken biryani", "https://www.indianhealthyrecipes.com/?p=347",
         "Bone-in one-pot version of the Bengaluru Andhra-restaurant biryani; heat mainly from green chillies.")],
    "girmit": [("Hebbar's Kitchen: Girmit", "https://hebbarskitchen.com/girmit-masala-puffed-rice-mandakki/",
                "Same gojju-and-putani method, with photos."),
               ("Indian Veggie Delight: Girmit", "https://www.indianveggiedelight.com/girmit",
                "Hubballi-Dharwad style, served with mirchi bajji.")],
    "masala-chai": [("Dishoom: Masala chai (official recipe)", "https://www.dishoom.com/journal/recipes/masala-chai/",
                     "The Dishoom cookbook's own chai, published free on dishoom.com; more spices, longer brew.")],
    "dal-makhani": [("Dishoom: House black daal (book recipe, via Foodism)", "https://foodism.co.uk/recipes/dishoom-black-daal",
                     "Dishoom's signature dal from their cookbook; a 4–5 hour stovetop version without rajma."),
                    ("Meera Sodha: Black dal makhani (extract from Made in India)",
                     "https://uk.news.yahoo.com/meera-sodhas-black-dal-makhani-070008779.html",
                     "Published extract from Made in India; a home-kitchen version.")],
    "kadai-paneer": [("Dassana Amit: Kadai paneer", "https://www.vegrecipesofindia.com/kadai-paneer-recipe-kadai-paneer/",
                      "Restaurant-style semi-dry version with a freshly ground kadai masala; uses more oil.")],
    "baingan-bharta": [("Dassana Amit: Baingan bharta", "https://www.vegrecipesofindia.com/baingan-bharta-recipe/",
                        "Family-style Punjabi bharta with step photos of flame-roasting."),
                       ("Swasthi: Baingan bharta", "https://www.indianhealthyrecipes.com/baingan-bharta",
                        "Three ways to roast the brinjal, including stovetop and air fryer.")],
    "gajar-halwa": [("Dassana Amit: Gajar ka halwa", "https://www.vegrecipesofindia.com/gajar-halwa-recipe-gajar-ka-halwa/",
                     "Traditional milk method plus khoya, condensed-milk and pressure-cooker shortcuts.")],
    "kadhi-pakora": [("Hebbars Kitchen: Kadhi pakora", "https://hebbarskitchen.com/kadhi-pakora-recipe-punjabi-kadhi-recipe/",
                      "Punjabi kadhi with deep-fried besan pakoras; video included.")],
    "instant-rava-idli": [("Hebbars Kitchen: Rava idli", "https://hebbarskitchen.com/rava-idli-recipe-instant-semolina-idli/",
                           "MTR-style instant rava idli with a video; same no-ferment method.")],
    "tomato-rasam": [("Hebbars Kitchen: Tomato rasam in the cooker", "https://hebbarskitchen.com/rasam-recipe-easy-tomato-rasam-recipe/",
                      "Udupi-style tomato saaru with a homemade rasam powder; video included.")],
}
for _g in GAP:
    _g["links"] = [{"title": t, "url": u, "checked": CHECKED, "scope": s} for t, u, s in LINKS.get(_g["id"], [])]
