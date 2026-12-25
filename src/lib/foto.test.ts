import { expect, it } from 'vitest';
import { kiesBeelden } from './foto';

it('houdt de volgorde van Claude aan en slaat vlaggen over', () => {
  const antwoord = {
    query: {
      normalized: [{ from: 'hierve el Agua', to: 'Hierve el Agua' }],
      redirects: [{ from: 'Teotihuacán', to: 'Teotihuacan' }],
      pages: [
        { title: 'Teotihuacan', pageimage: 'ZA77_Teotihuacán.jpg' },
        { title: 'Mexico', pageimage: 'Flag_of_Mexico.svg' },
        { title: 'Hierve el Agua', pageimage: 'HierveElAguaMexico1.JPG' },
        { title: 'Zonder foto' },
      ],
    },
  };
  expect(kiesBeelden(['Mexico', 'hierve el Agua', 'Zonder foto', 'Bestaat niet', 'Teotihuacán'], antwoord)).toEqual([
    { onderwerp: 'Hierve el Agua', beeld: 'HierveElAguaMexico1.JPG' },
    { onderwerp: 'Teotihuacan', beeld: 'ZA77_Teotihuacán.jpg' },
  ]);
  expect(kiesBeelden(['X'], {})).toEqual([]);
});
