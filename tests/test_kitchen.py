import json
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tools'))
from cooking_assistant import answer, retrieve
from editorial import PILOT

class RecipeTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data=json.loads((ROOT/'data/data.json').read_text(encoding='utf-8'))
        cls.recipes={r['id']:r for r in cls.data['recipes']}
    def test_structural_contract(self):
        self.assertEqual(len(self.recipes),188)
        pantry={p['key'] for p in self.data['pantry']}
        for r in self.recipes.values():
            self.assertTrue(r['steps']);self.assertTrue(r['ingredients']);self.assertGreater(r['yield'],0)
            self.assertFalse(r['review']['kitchenTested'])
            for t in r['needs']+r['strict']: self.assertTrue(set(t.split('|'))<=pantry)
            for d in r['dependencies']: self.assertIn(d,self.recipes)
            self.assertEqual(len(r['steps']),len(r['methodSteps']))
    def test_household_food_rules(self):
        """No beef, pork or alcohol anywhere; diet labels must match what the recipe needs."""
        import re
        banned=re.compile(r'\b(beef|pork|bacon|ham|lard|sausages?|salami|pepperoni|prosciutto|pancetta|chorizo|veal|gelatine?|wine|beer|rum|brandy|whisky|vodka|sake|mirin|liqueur)\b',re.I)
        meat={'chicken','chickenbl','mince','fish','prawns','mutton'}
        for r in self.recipes.values():
            text=json.dumps({k:r.get(k) for k in ('title','sub','intro','ingredients','steps','tips','var','serve','note')},ensure_ascii=False)
            self.assertIsNone(banned.search(text),r['id'])
            sole=[set(t.split('|')) for t in r['needs']]
            if r['diet']=='veg': self.assertFalse(any(s<=meat|{'eggs'} for s in sole),r['id'])
            if r['diet']=='egg': self.assertFalse(any(s<=meat for s in sole),r['id'])
        for x in self.data['extras']: self.assertIsNone(banned.search(x['title']),x['id'])
        for b in self.data['library']['recipes']:
            self.assertIsNone(banned.search(b['t']+' '+' '.join(b.get('alt',[]))),b['id'])
            if b['d']!='nonveg': self.assertFalse(set(b.get('mi',[]))&meat,b['id'])
    def test_660_curries_bookshelf_is_folded_into_the_library(self):
        """The old Bookshelf (660 Curries) now lives in the library: every bookshelf dish is a library dish with its
        pantry items, flags, base recipes and PDF page, so nothing was lost and there is one place to look."""
        lib=self.data['library']; pantry={p['key'] for p in self.data['pantry']}; ids={r['id'] for r in lib['recipes']}
        self.assertNotIn('book3',self.data)
        b3=json.loads((ROOT/'data'/'b3_index.json').read_text(encoding='utf-8'))
        x={r['x']:r for r in lib['recipes'] if 'x' in r}
        self.assertEqual(set(x),{r['id'] for r in b3['recipes']})
        for r in x.values():
            self.assertEqual(r['b'],'iyer',r['id']); self.assertIsInstance(r['pp'],int)
            self.assertTrue(set(r.get('mi',[]))<=pantry,r['id']); self.assertTrue(set(r.get('us',[]))<=ids,r['id'])
            self.assertTrue(set(r.get('fl',[]))<={'oven','grill','overnight','cooker'},r['id'])
        for l in lib['lessons']['items']:
            self.assertTrue(set(l['dishes'])<=ids,l['id']); self.assertTrue(set(l['pantry'])<=pantry,l['id'])
        page=(ROOT/'index.html').read_text(encoding='utf-8')
        self.assertNotIn('id="panel-books"',page); self.assertNotIn('data-go="books"',page)
        for f in ('pdf.min.js','pdf.worker.min.js','LICENSE'): self.assertTrue((ROOT/'vendor'/'pdfjs'/f).exists(),f)
    def test_library_is_an_index_only(self):
        """The cookbook library is from published books and this site is public: titles, pages and tags only.
        The full recipes are loaded on each device from the owner's own zips (src/library.js)."""
        import re
        lib=self.data['library']; codes={b['code'] for b in lib['books']}
        self.assertGreater(len(lib['recipes']),2000)
        self.assertEqual(len({r['id'] for r in lib['recipes']}),len(lib['recipes']))
        banned=re.compile(r'\b(beef|pork|bacon|ham|lard|sausages?|salami|veal|gelatine?|wine|beer|rum|brandy|whisky|vodka|feni|toddy|liqueur)\b',re.I)
        for r in lib['recipes']:
            self.assertTrue(set(r)<={'id','t','alt','d','ty','b','ch','sv','or','pg','ocr','img','bp','tm','x','pp','mi','fl','us'},r['id'])
            self.assertIn(r['b'],codes); self.assertIn(r['ty'],lib['types']); self.assertIn(r['d'],('veg','egg','nonveg'))
            self.assertLess(len(r['t']),140,r['id']); self.assertLessEqual(len(r.get('sv','')+r.get('or','')+r.get('tm','')),140,r['id'])
            self.assertIsNone(banned.search(r['t']+' '+' '.join(r.get('alt',[]))),r['id'])
            if r['ty'] in ('chicken-poultry','lamb-mutton','fish-seafood','other-meat'): self.assertEqual(r['d'],'nonveg',r['id'])
        js=(ROOT/'src'/'library.js').read_text(encoding='utf-8'); page=(ROOT/'index.html').read_text(encoding='utf-8')
        self.assertIn('indexedDB.open("kfz-library"',js); self.assertNotIn('fetch(',js)
        self.assertIn('id="panel-lib"',page); self.assertIn('function renderLib',page)
    def test_fasting_dishes(self):
        """The weekly fast plans from these: no grains, pulses, onion or garlic."""
        import re
        fast=[r for r in self.recipes.values() if r.get('fast')]
        self.assertGreaterEqual(len(fast),6)
        bad=re.compile(r'\b(onion|garlic|atta|rice|wheat|maida|besan|dal|rava|bread|hing)\b',re.I)
        for r in fast:
            names=' '.join(i['name'] for g in r['ingredients'] for i in g['items'])
            self.assertIsNone(bad.search(names),r['id'])
            self.assertIn(r['course'],('breakfast','main'),r['id'])
        self.assertTrue(any(r['course']=='breakfast' for r in fast)); self.assertTrue(any(r['course']=='main' for r in fast))
    def test_meal_prep_method(self):
        mp=self.data['mealprep']; self.assertGreaterEqual(len(mp['principles']),5)
        for s in mp['sources']: self.assertTrue(s['url'].startswith('https://'))
    def test_prep_guides(self):
        import re
        guides=self.data['prep']; self.assertGreaterEqual(len(guides),9)
        self.assertEqual(len({g['id'] for g in guides}),len(guides))
        for g in guides:
            self.assertTrue(g['steps']) ; self.assertTrue(g['sources'],g['id'])
            for s in g['sources']: self.assertTrue(s['url'].startswith('https://')); self.assertTrue(s['scope'])
            if g.get('match'): re.compile(g['match'])
        linked=[r['id'] for r in self.recipes.values() if any(k in json.dumps(r['ingredients']).lower() for g in guides for k in g['keywords'])]
        self.assertGreater(len(linked),50)
    def test_pilot_and_time_uncertainty(self):
        self.assertEqual(len(PILOT),12)
        self.assertEqual(self.recipes['moong-dal-chilla']['timing']['prerequisiteMinutes'],[180,240])
        self.assertIsNone(self.recipes['korean-egg-rice-bowl']['timing']['prerequisiteMinutes'])
    def test_fixed_source_contradictions(self):
        r=self.recipes['phulka-soft-chapati']
        self.assertNotIn('2 cups',r['ingredients'][0]['items'][0]['note'])
        self.assertNotIn('30 g',' '.join(r['steps']))
        self.assertNotIn('7 tbsp',json.dumps(self.recipes['moong-dal-chilla']))
    def test_regional_sources_and_method_amounts(self):
        import re
        from nutrition import add, rounded, scaled
        for r in self.recipes.values():
            if not r.get('contentReview'): continue
            self.assertGreaterEqual(len(r['sources']),2)
            self.assertFalse(r['review']['kitchenTested'])
            items={i['id']:i for g in r['ingredients'] for i in g['items']}
            used=set(re.findall(r'\{\{([a-z0-9-]+)\}\}', ' '.join(r['stepTemplates'])))
            self.assertEqual(used,set(items),r['id'])
            self.assertNotIn('{{',' '.join(r['steps']))
            totals={}
            for i in items.values():
                if i['key']!='water': add(totals,i['key'],i.get('nutritionGrams',i['grams']))
            self.assertEqual(r['nutr'],rounded(scaled(totals,1/r['yield'])))

    def test_retrieval_prioritizes_preparation(self):
        r=self.recipes['moong-dal-chilla']
        self.assertTrue(any(d['id'].startswith('prep-') for d in retrieve(r,'What should I prepare first?')))
    def test_no_model_network_by_default(self):
        with patch('cooking_assistant.urlopen',side_effect=AssertionError('unexpected network')):
            result=answer(self.recipes['moong-dal-chilla'],'How long does soaking take?')
        self.assertEqual(result['mode'],'Local recipe search · no model')
        self.assertTrue(result['evidence'])
    def test_missing_evidence_and_scope(self):
        r=self.recipes['phulka-soft-chapati']
        self.assertEqual(answer(r,'quasar extrapolation')['mode'],'Insufficient evidence')
        self.assertEqual(answer(r,'Predict bitcoin')['mode'],'Cooking-only scope')
        self.assertIn('review required',answer(r,'Is overnight raw chicken safe?')['mode'])
    def test_local_model_failure_falls_back(self):
        def unavailable(*args): raise OSError('offline')
        r=self.recipes['moong-dal-chilla']
        self.assertIn('fallback',answer(r,'What to prepare first?','test',unavailable)['mode'])
    def test_model_cannot_generate_recipe_facts(self):
        r=self.recipes['moong-dal-chilla']
        def fake(*args): return {'evidence_ids':['prep-1'],'insufficient':False,'invented':'Cook at 900 degrees'}
        result=answer(r,'What to prepare first?','test',fake)
        self.assertNotIn('900',json.dumps(result));self.assertEqual(len(result['evidence']),1)

if __name__=='__main__': unittest.main()
