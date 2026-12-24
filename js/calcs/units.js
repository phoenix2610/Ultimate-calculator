(function (UC) {
  'use strict';
  const h = UC.h, F = UC.fmt;

  const U = {
    length: { name: 'Length', glyph: 'm', base: 'm', def: ['m', 'ft'], kw: 'meter feet inch cm km mile yard', units: [
      ['nm', 'Nanometer', 1e-9], ['µm', 'Micrometer', 1e-6], ['mm', 'Millimeter', 1e-3], ['cm', 'Centimeter', 1e-2], ['dm', 'Decimeter', 0.1], ['m', 'Meter', 1], ['km', 'Kilometer', 1e3],
      ['in', 'Inch', 0.0254], ['ft', 'Foot', 0.3048], ['yd', 'Yard', 0.9144], ['mi', 'Mile', 1609.344], ['nmi', 'Nautical mile', 1852], ['mil', 'Mil (thou)', 2.54e-5],
      ['hand', 'Hand', 0.1016], ['ftm', 'Fathom', 1.8288], ['ch', 'Chain', 20.1168], ['rd', 'Rod', 5.0292], ['fur', 'Furlong', 201.168], ['lea', 'League', 4828.032],
      ['Å', 'Ångström', 1e-10], ['pm', 'Picometer', 1e-12], ['au', 'Astronomical unit', 1.495978707e11], ['ly', 'Light-year', 9.4607304725808e15], ['pc', 'Parsec', 3.0856775814913673e16],
      ['pt', 'Point (typographic)', 0.0254 / 72], ['cubit', 'Cubit', 0.4572], ['span', 'Span', 0.2286], ['gaz', 'Gaz', 0.9144], ['li', 'Li (Chinese)', 500]] },
    mass: { name: 'Weight & Mass', glyph: 'kg', base: 'kg', def: ['kg', 'lb'], kw: 'kilogram pound ounce gram ton stone weight', units: [
      ['µg', 'Microgram', 1e-9], ['mg', 'Milligram', 1e-6], ['g', 'Gram', 1e-3], ['kg', 'Kilogram', 1], ['t', 'Metric ton (tonne)', 1000], ['q', 'Quintal', 100],
      ['oz', 'Ounce', 0.028349523125], ['lb', 'Pound', 0.45359237], ['st', 'Stone', 6.35029318], ['sh tn', 'Short ton (US)', 907.18474], ['lg tn', 'Long ton (UK)', 1016.0469088],
      ['ct', 'Carat', 2e-4], ['gr', 'Grain', 6.479891e-5], ['dr', 'Dram', 0.0017718451953125], ['ozt', 'Troy ounce', 0.0311034768], ['lbt', 'Troy pound', 0.3732417216], ['dwt', 'Pennyweight', 0.00155517384],
      ['tola', 'Tola', 0.0116638125], ['slug', 'Slug', 14.59390294], ['Da', 'Dalton (u)', 1.6605390666e-27], ['M☉', 'Solar mass', 1.98847e30], ['M⊕', 'Earth mass', 5.9722e24]] },
    temperature: { name: 'Temperature', glyph: '°', base: 'K', def: ['°C', '°F'], kw: 'celsius fahrenheit kelvin rankine', units: [
      ['°C', 'Celsius', (x) => x + 273.15, (k) => k - 273.15], ['°F', 'Fahrenheit', (x) => (x - 32) * 5 / 9 + 273.15, (k) => (k - 273.15) * 9 / 5 + 32], ['K', 'Kelvin', (x) => x, (k) => k],
      ['°R', 'Rankine', (x) => x * 5 / 9, (k) => k * 9 / 5], ['°Ré', 'Réaumur', (x) => x * 1.25 + 273.15, (k) => (k - 273.15) * 0.8], ['°De', 'Delisle', (x) => 373.15 - x * 2 / 3, (k) => (373.15 - k) * 1.5],
      ['°N', 'Newton', (x) => x * 100 / 33 + 273.15, (k) => (k - 273.15) * 33 / 100], ['°Rø', 'Rømer', (x) => (x - 7.5) * 40 / 21 + 273.15, (k) => (k - 273.15) * 21 / 40 + 7.5]] },
    area: { name: 'Area', glyph: 'm²', base: 'm²', def: ['m²', 'ft²'], kw: 'square meter feet acre hectare', units: [
      ['mm²', 'Square millimeter', 1e-6], ['cm²', 'Square centimeter', 1e-4], ['m²', 'Square meter', 1], ['ha', 'Hectare', 1e4], ['km²', 'Square kilometer', 1e6], ['a', 'Are', 100],
      ['in²', 'Square inch', 6.4516e-4], ['ft²', 'Square foot', 0.09290304], ['yd²', 'Square yard', 0.83612736], ['ac', 'Acre', 4046.8564224], ['mi²', 'Square mile', 2589988.110336],
      ['rood', 'Rood', 1011.7141056], ['cent', 'Cent (India)', 40.468564224], ['gunta', 'Guntha (India)', 101.17141056], ['bigha', 'Bigha (Rajasthan, pucca)', 2529.285264], ['marla', 'Marla (Pakistan)', 25.29285264],
      ['kanal', 'Kanal', 505.857], ['ping', 'Ping (Taiwan)', 3.305785], ['tsubo', 'Tsubo (Japan)', 3.305785], ['b', 'Barn', 1e-28]] },
    volume: { name: 'Volume', glyph: 'L', base: 'L', def: ['L', 'gal'], kw: 'liter gallon cup ml cubic', units: [
      ['mm³', 'Cubic millimeter', 1e-6], ['mL', 'Milliliter', 1e-3], ['cL', 'Centiliter', 1e-2], ['dL', 'Deciliter', 0.1], ['L', 'Liter', 1], ['m³', 'Cubic meter', 1000], ['km³', 'Cubic kilometer', 1e12],
      ['in³', 'Cubic inch', 0.016387064], ['ft³', 'Cubic foot', 28.316846592], ['yd³', 'Cubic yard', 764.554857984],
      ['gal', 'US gallon', 3.785411784], ['qt', 'US quart', 0.946352946], ['pt', 'US pint', 0.473176473], ['cup', 'US cup', 0.2365882365], ['fl oz', 'US fluid ounce', 0.0295735295625],
      ['tbsp', 'US tablespoon', 0.01478676478125], ['tsp', 'US teaspoon', 0.00492892159375],
      ['imp gal', 'Imperial gallon', 4.54609], ['imp qt', 'Imperial quart', 1.1365225], ['imp pt', 'Imperial pint', 0.56826125], ['imp fl oz', 'Imperial fluid ounce', 0.0284130625],
      ['m cup', 'Metric cup', 0.25], ['bbl', 'Oil barrel', 158.987294928], ['bu', 'US bushel', 35.23907016688], ['ac·ft', 'Acre-foot', 1233481.83754752], ['TMC', 'TMC ft', 28316846.592]] },
    speed: { name: 'Speed', glyph: 'km/h', base: 'm/s', def: ['km/h', 'mph'], kw: 'velocity kph mph knots mach', units: [
      ['m/s', 'Meter per second', 1], ['km/h', 'Kilometer per hour', 1 / 3.6], ['mph', 'Mile per hour', 0.44704], ['kn', 'Knot', 1852 / 3600], ['ft/s', 'Foot per second', 0.3048],
      ['km/s', 'Kilometer per second', 1000], ['in/s', 'Inch per second', 0.0254], ['Mach', 'Mach (sea level, 15 °C)', 340.29], ['c', 'Speed of light', 299792458], ['min/km', 'Pace — min per km', (x) => 1000 / (x * 60), (b) => 1000 / (b * 60)], ['min/mi', 'Pace — min per mile', (x) => 1609.344 / (x * 60), (b) => 1609.344 / (b * 60)]] },
    time: { name: 'Time', glyph: 's', base: 's', def: ['h', 'min'], kw: 'seconds minutes hours days weeks years', units: [
      ['ps', 'Picosecond', 1e-12], ['ns', 'Nanosecond', 1e-9], ['µs', 'Microsecond', 1e-6], ['ms', 'Millisecond', 1e-3], ['s', 'Second', 1], ['min', 'Minute', 60], ['h', 'Hour', 3600], ['d', 'Day', 86400],
      ['wk', 'Week', 604800], ['fn', 'Fortnight', 1209600], ['mo', 'Month (average)', 2629746], ['yr', 'Year (Gregorian)', 31556952], ['dec', 'Decade', 315569520], ['c', 'Century', 3155695200], ['ka', 'Millennium', 31556952000], ['sh', 'Shake', 1e-8]] },
    data: { name: 'Data Storage', glyph: 'GB', base: 'B', def: ['GB', 'GiB'], kw: 'bytes kilobyte megabyte gigabyte terabyte bits', units: [
      ['b', 'Bit', 1 / 8], ['nib', 'Nibble', 0.5], ['B', 'Byte', 1], ['kb', 'Kilobit', 125], ['KB', 'Kilobyte', 1e3], ['Mb', 'Megabit', 125e3], ['MB', 'Megabyte', 1e6], ['Gb', 'Gigabit', 1.25e8], ['GB', 'Gigabyte', 1e9],
      ['TB', 'Terabyte', 1e12], ['PB', 'Petabyte', 1e15], ['EB', 'Exabyte', 1e18], ['ZB', 'Zettabyte', 1e21], ['KiB', 'Kibibyte', 1024], ['MiB', 'Mebibyte', 1048576], ['GiB', 'Gibibyte', 1073741824],
      ['TiB', 'Tebibyte', 1099511627776], ['PiB', 'Pebibyte', 1125899906842624], ['CD', 'CD (700 MB)', 7e8], ['DVD', 'DVD (4.7 GB)', 4.7e9], ['BD', 'Blu-ray (25 GB)', 2.5e10]] },
    datarate: { name: 'Data Transfer Rate', glyph: 'Mbps', base: 'bps', def: ['Mbps', 'MB/s'], kw: 'bandwidth internet speed mbps', units: [
      ['bps', 'Bit per second', 1], ['kbps', 'Kilobit per second', 1e3], ['Mbps', 'Megabit per second', 1e6], ['Gbps', 'Gigabit per second', 1e9], ['Tbps', 'Terabit per second', 1e12],
      ['B/s', 'Byte per second', 8], ['kB/s', 'Kilobyte per second', 8e3], ['MB/s', 'Megabyte per second', 8e6], ['GB/s', 'Gigabyte per second', 8e9], ['KiB/s', 'Kibibyte per second', 8192], ['MiB/s', 'Mebibyte per second', 8388608], ['GiB/s', 'Gibibyte per second', 8589934592]] },
    pressure: { name: 'Pressure', glyph: 'Pa', base: 'Pa', def: ['bar', 'psi'], kw: 'psi bar atm pascal torr tire', units: [
      ['Pa', 'Pascal', 1], ['hPa', 'Hectopascal', 100], ['kPa', 'Kilopascal', 1e3], ['MPa', 'Megapascal', 1e6], ['GPa', 'Gigapascal', 1e9], ['bar', 'Bar', 1e5], ['mbar', 'Millibar', 100], ['atm', 'Atmosphere', 101325],
      ['psi', 'Pound per sq inch', 6894.757293168], ['ksi', 'Kilopound per sq inch', 6894757.293168], ['psf', 'Pound per sq foot', 47.88025898], ['Torr', 'Torr', 101325 / 760], ['mmHg', 'Millimeter of mercury', 133.322387415],
      ['inHg', 'Inch of mercury', 3386.389], ['cmH₂O', 'Centimeter of water', 98.0665], ['inH₂O', 'Inch of water', 249.08891], ['at', 'Technical atmosphere (kgf/cm²)', 98066.5]] },
    energy: { name: 'Energy', glyph: 'J', base: 'J', def: ['kcal', 'kJ'], kw: 'joule calorie kwh btu electron volt', units: [
      ['J', 'Joule', 1], ['kJ', 'Kilojoule', 1e3], ['MJ', 'Megajoule', 1e6], ['GJ', 'Gigajoule', 1e9], ['cal', 'Calorie', 4.184], ['kcal', 'Kilocalorie (food Calorie)', 4184], ['Wh', 'Watt-hour', 3600], ['kWh', 'Kilowatt-hour', 3.6e6],
      ['MWh', 'Megawatt-hour', 3.6e9], ['eV', 'Electronvolt', 1.602176634e-19], ['keV', 'Kiloelectronvolt', 1.602176634e-16], ['MeV', 'Megaelectronvolt', 1.602176634e-13], ['BTU', 'British thermal unit', 1055.05585262],
      ['thm', 'Therm', 105505585.262], ['ft·lbf', 'Foot-pound', 1.3558179483314004], ['erg', 'Erg', 1e-7], ['hp·h', 'Horsepower-hour', 2684519.537696], ['tTNT', 'Ton of TNT', 4.184e9], ['quad', 'Quad', 1.05505585262e18], ['boe', 'Barrel of oil equivalent', 6.1178632e9]] },
    power: { name: 'Power', glyph: 'W', base: 'W', def: ['kW', 'hp'], kw: 'watt horsepower btu/h', units: [
      ['mW', 'Milliwatt', 1e-3], ['W', 'Watt', 1], ['kW', 'Kilowatt', 1e3], ['MW', 'Megawatt', 1e6], ['GW', 'Gigawatt', 1e9], ['hp', 'Horsepower (mechanical)', 745.69987158227022], ['PS', 'Metric horsepower', 735.49875],
      ['hp(E)', 'Electrical horsepower', 746], ['BTU/h', 'BTU per hour', 0.29307107017], ['ft·lbf/s', 'Foot-pound per second', 1.3558179483314004], ['cal/s', 'Calorie per second', 4.184], ['kcal/h', 'Kilocalorie per hour', 1.162222222],
      ['TR', 'Ton of refrigeration', 3516.8528420667], ['erg/s', 'Erg per second', 1e-7], ['dBm', 'dBm', (x) => Math.pow(10, x / 10) / 1000, (w) => 10 * Math.log10(w * 1000)]] },
    force: { name: 'Force', glyph: 'N', base: 'N', def: ['N', 'lbf'], kw: 'newton pound force kgf dyne', units: [
      ['N', 'Newton', 1], ['kN', 'Kilonewton', 1e3], ['MN', 'Meganewton', 1e6], ['dyn', 'Dyne', 1e-5], ['lbf', 'Pound-force', 4.4482216152605], ['kgf', 'Kilogram-force', 9.80665], ['ozf', 'Ounce-force', 0.27801385095378],
      ['pdl', 'Poundal', 0.138254954376], ['kip', 'Kip', 4448.2216152605], ['tf', 'Tonne-force', 9806.65]] },
    angle: { name: 'Angle', glyph: '°', base: 'rad', def: ['°', 'rad'], kw: 'degrees radians gradians arcminute', units: [
      ['°', 'Degree', Math.PI / 180], ['rad', 'Radian', 1], ['grad', 'Gradian', Math.PI / 200], ['′', 'Arcminute', Math.PI / 10800], ['″', 'Arcsecond', Math.PI / 648000], ['mrad', 'Milliradian', 1e-3],
      ['turn', 'Turn / revolution', 2 * Math.PI], ['mil', 'NATO mil', 2 * Math.PI / 6400], ['quad', 'Quadrant', Math.PI / 2], ['hr', 'Hour angle', Math.PI / 12]] },
    frequency: { name: 'Frequency', glyph: 'Hz', base: 'Hz', def: ['MHz', 'kHz'], kw: 'hertz rpm', units: [
      ['mHz', 'Millihertz', 1e-3], ['Hz', 'Hertz', 1], ['kHz', 'Kilohertz', 1e3], ['MHz', 'Megahertz', 1e6], ['GHz', 'Gigahertz', 1e9], ['THz', 'Terahertz', 1e12], ['rpm', 'Revolutions per minute', 1 / 60],
      ['rad/s', 'Radian per second', 1 / (2 * Math.PI)], ['deg/s', 'Degree per second', 1 / 360], ['bpm', 'Beats per minute', 1 / 60]] },
    fuel: { name: 'Fuel Economy', glyph: 'mpg', base: 'km/L', def: ['L/100km', 'mpg'], kw: 'mpg km/l liters per 100 km mileage', units: [
      ['km/L', 'Kilometer per liter', 1], ['L/100km', 'Liter per 100 km', (x) => 100 / x, (b) => 100 / b], ['mpg', 'Miles per gallon (US)', 0.425143707], ['mpg(UK)', 'Miles per gallon (UK)', 0.354006189],
      ['mi/L', 'Mile per liter', 1.609344], ['km/gal', 'Kilometer per US gallon', 1 / 3.785411784], ['gal/100mi', 'US gallons per 100 miles', (x) => 100 * 1.609344 / (x * 3.785411784), (b) => 100 * 1.609344 / (b * 3.785411784)]] },
    torque: { name: 'Torque', glyph: 'N·m', base: 'N·m', def: ['N·m', 'lbf·ft'], kw: 'torque newton meter foot pound', units: [
      ['N·m', 'Newton-meter', 1], ['kN·m', 'Kilonewton-meter', 1e3], ['N·cm', 'Newton-centimeter', 0.01], ['lbf·ft', 'Pound-foot', 1.3558179483314004], ['lbf·in', 'Pound-inch', 0.1129848290276167],
      ['ozf·in', 'Ounce-inch', 0.00706155181422604], ['kgf·m', 'Kilogram-meter', 9.80665], ['kgf·cm', 'Kilogram-centimeter', 0.0980665], ['dyn·cm', 'Dyne-centimeter', 1e-7]] },
    density: { name: 'Density', glyph: 'ρ', base: 'kg/m³', def: ['g/cm³', 'lb/ft³'], kw: 'density mass per volume', units: [
      ['kg/m³', 'Kilogram per cubic meter', 1], ['g/cm³', 'Gram per cubic centimeter', 1000], ['g/mL', 'Gram per milliliter', 1000], ['kg/L', 'Kilogram per liter', 1000], ['g/L', 'Gram per liter', 1], ['mg/L', 'Milligram per liter', 1e-3],
      ['lb/ft³', 'Pound per cubic foot', 16.01846337396], ['lb/in³', 'Pound per cubic inch', 27679.90471], ['lb/gal', 'Pound per US gallon', 119.8264273], ['oz/in³', 'Ounce per cubic inch', 1729.994044], ['slug/ft³', 'Slug per cubic foot', 515.3788184]] },
    acceleration: { name: 'Acceleration', glyph: 'm/s²', base: 'm/s²', def: ['m/s²', 'g'], kw: 'acceleration g-force gal', units: [
      ['m/s²', 'Meter per second²', 1], ['g', 'Standard gravity', 9.80665], ['ft/s²', 'Foot per second²', 0.3048], ['in/s²', 'Inch per second²', 0.0254], ['Gal', 'Gal (cm/s²)', 0.01], ['km/h/s', 'km/h per second', 1 / 3.6], ['mph/s', 'mph per second', 0.44704]] },
    flow: { name: 'Flow Rate', glyph: 'L/min', base: 'm³/s', def: ['L/min', 'gpm'], kw: 'flow rate volumetric gpm cfm', units: [
      ['m³/s', 'Cubic meter per second', 1], ['m³/h', 'Cubic meter per hour', 1 / 3600], ['L/s', 'Liter per second', 1e-3], ['L/min', 'Liter per minute', 1 / 60000], ['L/h', 'Liter per hour', 1 / 3.6e6], ['mL/min', 'Milliliter per minute', 1 / 6e7],
      ['gpm', 'US gallon per minute', 3.785411784e-3 / 60], ['gph', 'US gallon per hour', 3.785411784e-3 / 3600], ['cfs', 'Cubic foot per second', 0.028316846592], ['cfm', 'Cubic foot per minute', 0.028316846592 / 60], ['bbl/d', 'Barrel per day', 0.158987294928 / 86400], ['MLD', 'Megaliter per day', 1000 / 86400]] },
    illuminance: { name: 'Illuminance', glyph: 'lx', base: 'lx', def: ['lx', 'fc'], kw: 'lux foot candle light', units: [['lx', 'Lux', 1], ['fc', 'Foot-candle', 10.763910417], ['ph', 'Phot', 1e4], ['nx', 'Nox', 1e-3], ['lm/ft²', 'Lumen per sq foot', 10.763910417]] },
    current: { name: 'Electric Current', glyph: 'A', base: 'A', def: ['A', 'mA'], kw: 'ampere amps current', units: [['µA', 'Microampere', 1e-6], ['mA', 'Milliampere', 1e-3], ['A', 'Ampere', 1], ['kA', 'Kiloampere', 1e3], ['abA', 'Abampere', 10], ['statA', 'Statampere', 3.33564e-10]] },
    voltage: { name: 'Voltage', glyph: 'V', base: 'V', def: ['V', 'kV'], kw: 'volt voltage potential', units: [['µV', 'Microvolt', 1e-6], ['mV', 'Millivolt', 1e-3], ['V', 'Volt', 1], ['kV', 'Kilovolt', 1e3], ['MV', 'Megavolt', 1e6], ['abV', 'Abvolt', 1e-8], ['statV', 'Statvolt', 299.792458]] },
    resistance: { name: 'Resistance', glyph: 'Ω', base: 'Ω', def: ['kΩ', 'Ω'], kw: 'ohm resistance', units: [['µΩ', 'Microohm', 1e-6], ['mΩ', 'Milliohm', 1e-3], ['Ω', 'Ohm', 1], ['kΩ', 'Kiloohm', 1e3], ['MΩ', 'Megaohm', 1e6], ['GΩ', 'Gigaohm', 1e9]] },
    charge: { name: 'Electric Charge & Battery', glyph: 'mAh', base: 'C', def: ['mAh', 'C'], kw: 'coulomb amp hour mah battery capacity', units: [['C', 'Coulomb', 1], ['mC', 'Millicoulomb', 1e-3], ['µC', 'Microcoulomb', 1e-6], ['nC', 'Nanocoulomb', 1e-9], ['Ah', 'Ampere-hour', 3600], ['mAh', 'Milliampere-hour', 3.6], ['e', 'Elementary charge', 1.602176634e-19], ['F', 'Faraday', 96485.33212]] },
    capacitance: { name: 'Capacitance', glyph: 'F', base: 'F', def: ['µF', 'nF'], kw: 'farad capacitor', units: [['F', 'Farad', 1], ['mF', 'Millifarad', 1e-3], ['µF', 'Microfarad', 1e-6], ['nF', 'Nanofarad', 1e-9], ['pF', 'Picofarad', 1e-12]] },
    inductance: { name: 'Inductance', glyph: 'H', base: 'H', def: ['mH', 'µH'], kw: 'henry inductor', units: [['H', 'Henry', 1], ['mH', 'Millihenry', 1e-3], ['µH', 'Microhenry', 1e-6], ['nH', 'Nanohenry', 1e-9]] },
    magnetic: { name: 'Magnetic Flux Density', glyph: 'T', base: 'T', def: ['T', 'G'], kw: 'tesla gauss magnetic field', units: [['T', 'Tesla', 1], ['mT', 'Millitesla', 1e-3], ['µT', 'Microtesla', 1e-6], ['nT', 'Nanotesla', 1e-9], ['G', 'Gauss', 1e-4], ['mG', 'Milligauss', 1e-7]] },
    radiation: { name: 'Radioactivity & Dose', glyph: 'Bq', base: 'Bq', def: ['Bq', 'Ci'], kw: 'becquerel curie radioactivity', units: [['Bq', 'Becquerel', 1], ['kBq', 'Kilobecquerel', 1e3], ['MBq', 'Megabecquerel', 1e6], ['GBq', 'Gigabecquerel', 1e9], ['Ci', 'Curie', 3.7e10], ['mCi', 'Millicurie', 3.7e7], ['µCi', 'Microcurie', 3.7e4], ['Rd', 'Rutherford', 1e6], ['dpm', 'Disintegrations per minute', 1 / 60]] },
    dose: { name: 'Radiation Dose', glyph: 'Sv', base: 'Sv', def: ['mSv', 'rem'], kw: 'sievert rem gray rad radiation', units: [['Sv', 'Sievert', 1], ['mSv', 'Millisievert', 1e-3], ['µSv', 'Microsievert', 1e-6], ['rem', 'Rem', 0.01], ['mrem', 'Millirem', 1e-5], ['Gy', 'Gray (for γ/X-ray)', 1], ['rad', 'Rad (for γ/X-ray)', 0.01], ['BED', 'Banana equivalent dose', 1e-7]] },
    viscosity: { name: 'Viscosity (Dynamic)', glyph: 'Pa·s', base: 'Pa·s', def: ['cP', 'Pa·s'], kw: 'viscosity poise centipoise', units: [['Pa·s', 'Pascal-second', 1], ['mPa·s', 'Millipascal-second', 1e-3], ['P', 'Poise', 0.1], ['cP', 'Centipoise', 1e-3], ['lb/(ft·s)', 'Pound per foot-second', 1.488163944], ['reyn', 'Reyn', 6894.757]] },
    kviscosity: { name: 'Viscosity (Kinematic)', glyph: 'cSt', base: 'm²/s', def: ['cSt', 'm²/s'], kw: 'kinematic viscosity stokes', units: [['m²/s', 'Square meter per second', 1], ['St', 'Stokes', 1e-4], ['cSt', 'Centistokes', 1e-6], ['ft²/s', 'Square foot per second', 0.09290304]] },
    typography: { name: 'Typography & CSS', glyph: 'px', base: 'px', def: ['pt', 'px'], kw: 'pixels points em rem typography css font size', units: [['px', 'Pixel (CSS, 96 dpi)', 1], ['pt', 'Point', 4 / 3], ['pc', 'Pica', 16], ['in', 'Inch', 96], ['cm', 'Centimeter', 96 / 2.54], ['mm', 'Millimeter', 96 / 25.4], ['Q', 'Quarter-millimeter', 96 / 101.6], ['em', 'Em (16 px base)', 16], ['rem', 'Rem (16 px base)', 16]] },
    cooking: { name: 'Cooking Measures', glyph: 'cup', base: 'mL', def: ['cup', 'mL'], kw: 'cooking cups tablespoons teaspoons kitchen recipe', units: [['mL', 'Milliliter', 1], ['L', 'Liter', 1000], ['tsp', 'Teaspoon (US)', 4.92892159375], ['tbsp', 'Tablespoon (US)', 14.78676478125], ['fl oz', 'Fluid ounce (US)', 29.5735295625], ['cup', 'Cup (US)', 236.5882365], ['pt', 'Pint (US)', 473.176473], ['qt', 'Quart (US)', 946.352946], ['gal', 'Gallon (US)', 3785.411784], ['m tsp', 'Metric teaspoon', 5], ['m tbsp', 'Metric tablespoon', 15], ['m cup', 'Metric cup', 250], ['AU tbsp', 'Australian tablespoon', 20], ['dash', 'Dash', 0.616115199], ['pinch', 'Pinch', 0.308057599], ['drop', 'Drop', 0.05]] },
    sound: { name: 'Sound Level & Ratio', glyph: 'dB', base: 'ratio', def: ['dB(power)', 'ratio'], kw: 'decibel db ratio neper', units: [['ratio', 'Power ratio', 1], ['dB(power)', 'Decibel (power)', (x) => Math.pow(10, x / 10), (r) => 10 * Math.log10(r)], ['dB(amp)', 'Decibel (amplitude)', (x) => Math.pow(10, x / 10), (r) => 10 * Math.log10(r)], ['Np', 'Neper', (x) => Math.exp(2 * x), (r) => Math.log(r) / 2], ['B', 'Bel', (x) => Math.pow(10, x), (r) => Math.log10(r)]] }
  };
  UC.units = U;

  function toBase(u, x) { return typeof u[2] === 'function' ? u[2](x) : x * u[2]; }
  function fromBase(u, b) { return typeof u[3] === 'function' ? u[3](b) : b / u[2]; }
  UC.convertUnit = function (cat, from, to, x) {
    const c = U[cat], a = c.units.find((u) => u[0] === from), b = c.units.find((u) => u[0] === to);
    return fromBase(b, toBase(a, x));
  };

  let count = 0;
  Object.keys(U).forEach((key) => {
    const c = U[key];
    count += c.units.length;
    UC.add({
      id: 'unit-' + key, cat: 'convert', name: c.name + ' Converter', glyph: c.glyph, popular: ['length', 'mass', 'temperature', 'volume'].includes(key),
      desc: c.units.length + ' units — ' + c.units.slice(0, 4).map((u) => u[1]).join(', ') + '…',
      keywords: 'convert conversion ' + c.kw + ' ' + c.units.map((u) => u[1] + ' ' + u[0]).join(' '),
      render: (box, ctx) => renderConverter(box, key, ctx.params)
    });
  });
  UC.unitCount = count;

  function renderConverter(box, key, params) {
    const c = U[key];
    const state = { v: params.v != null ? params.v : '1', from: params.from || c.def[0], to: params.to || c.def[1] };
    const opt = (sel) => c.units.map((u) => h('option', { value: u[0], text: u[1] + ' (' + u[0] + ')', selected: u[0] === sel }));
    const input = h('input', { class: 'inp conv-in', type: 'text', inputmode: 'decimal', value: state.v, 'aria-label': 'Value' });
    const fromSel = h('select', { class: 'inp', 'aria-label': 'From unit' }, opt(state.from));
    const toSel = h('select', { class: 'inp', 'aria-label': 'To unit' }, opt(state.to));
    const out = h('div', { class: 'conv-out' });
    const formula = h('div', { class: 'conv-formula' });
    const filter = h('input', { class: 'inp filter', type: 'search', placeholder: 'Filter units…' });
    const grid = h('div', { class: 'conv-grid' });
    const swap = h('button', { class: 'icon-btn conv-swap', type: 'button', title: 'Swap units', 'aria-label': 'Swap', html: UC.icon('swap'), onclick: () => { const t = fromSel.value; fromSel.value = toSel.value; toSel.value = t; update(); } });

    box.append(
      h('div', { class: 'card conv-card' },
        h('div', { class: 'conv-row' },
          h('div', { class: 'conv-side' }, h('label', { text: 'From' }), h('div', { class: 'ctl' }, input), h('div', { class: 'ctl select' }, fromSel)),
          swap,
          h('div', { class: 'conv-side' }, h('label', { text: 'To' }), out, h('div', { class: 'ctl select' }, toSel))
        ),
        formula
      ),
      h('div', { class: 'card' }, h('div', { class: 'card-title', html: UC.icon('grid') + '<b>All ' + c.name.toLowerCase() + ' units</b><span>click any value to copy</span>' }), filter, grid)
    );

    function update() {
      const x = UC.parseNum(input.value);
      const a = c.units.find((u) => u[0] === fromSel.value), b = c.units.find((u) => u[0] === toSel.value);
      const base = toBase(a, x), r = fromBase(b, base);
      out.innerHTML = '<span class="conv-val">' + (isNaN(x) ? '—' : F.sig(r, 12)) + '</span><span class="conv-unit">' + UC.esc(b[0]) + '</span>';
      const one = fromBase(b, toBase(a, 1));
      formula.innerHTML = isNaN(x) ? 'Enter a number to convert' : '<b>' + F.sig(x, 12) + ' ' + UC.esc(a[1]) + '</b> = <b>' + F.sig(r, 12) + ' ' + UC.esc(b[1]) + '</b>' + (typeof a[2] === 'number' && typeof b[2] === 'number' ? '<span>1 ' + UC.esc(a[0]) + ' = ' + F.sig(one, 10) + ' ' + UC.esc(b[0]) + ' · 1 ' + UC.esc(b[0]) + ' = ' + F.sig(1 / one, 10) + ' ' + UC.esc(a[0]) + '</span>' : '');
      const q = filter.value.trim().toLowerCase();
      grid.innerHTML = '';
      c.units.forEach((u) => {
        if (q && !(u[1] + ' ' + u[0]).toLowerCase().includes(q)) return;
        const val = isNaN(x) ? NaN : fromBase(u, base);
        const cell = h('button', { type: 'button', class: 'conv-cell' + (u[0] === b[0] ? ' on' : ''), html: '<span>' + UC.esc(u[1]) + '</span><b>' + F.sig(val, 10) + '</b><em>' + UC.esc(u[0]) + '</em>' });
        cell.addEventListener('click', () => UC.copy(F.plain(val, 12)));
        cell.addEventListener('dblclick', () => { toSel.value = u[0]; update(); });
        grid.append(cell);
      });
      try { history.replaceState(null, '', UC.url('/c/unit-') + key + '?v=' + encodeURIComponent(input.value) + '&from=' + encodeURIComponent(fromSel.value) + '&to=' + encodeURIComponent(toSel.value)); } catch (e) {  }
    }
    [input, filter].forEach((e) => e.addEventListener('input', update));
    [fromSel, toSel].forEach((e) => e.addEventListener('change', update));
    update();
    setTimeout(() => { input.focus(); input.select(); }, 50);
  }
  UC.renderConverter = renderConverter;

  const ING = [['Water', 236.6], ['Milk', 245], ['All-purpose flour', 125], ['Bread flour', 127], ['Whole-wheat flour', 120], ['Granulated sugar', 200], ['Brown sugar (packed)', 220], ['Powdered sugar', 120], ['Butter', 227], ['Vegetable oil', 218], ['Honey', 340], ['Maple syrup', 312], ['Rolled oats', 90], ['White rice (uncooked)', 185], ['Cocoa powder', 85], ['Table salt', 292], ['Baking powder', 220], ['Chopped nuts', 120], ['Chocolate chips', 170], ['Grated cheese', 100], ['Yogurt', 245], ['Peanut butter', 258], ['Cornstarch', 128], ['Heavy cream', 238]];
  UC.add({
    id: 'cooking-weight', cat: 'convert', name: 'Cups ↔ Grams (by Ingredient)', glyph: 'g/cup',
    desc: 'Baking conversions for 24 common ingredients',
    keywords: 'cups to grams baking flour sugar butter conversion ingredient weight volume',
    inputs: [
      { id: 'ing', label: 'Ingredient', type: 'select', options: ING.map((x, i) => [i, x[0]]), value: 2 },
      { id: 'amt', label: 'Amount', type: 'number', value: 1.5, half: true },
      { id: 'unit', label: 'Unit', type: 'select', options: [['cup', 'Cups'], ['tbsp', 'Tablespoons'], ['tsp', 'Teaspoons'], ['g', 'Grams'], ['oz', 'Ounces (weight)'], ['ml', 'Milliliters']], value: 'cup', half: true }
    ],
    compute(v) {
      const gpc = ING[v.ing][1];
      const toCups = { cup: 1, tbsp: 1 / 16, tsp: 1 / 48, ml: 1 / 236.588 };
      const grams = v.unit === 'g' ? v.amt : v.unit === 'oz' ? v.amt * 28.349523125 : v.amt * toCups[v.unit] * gpc;
      const cups = grams / gpc;
      return { results: [{ label: 'Grams', value: grams, fmt: 'num:1', primary: true, note: ING[v.ing][0] }, { label: 'Cups', value: cups, fmt: 'num:3' }, { label: 'Tablespoons', value: cups * 16, fmt: 'num:2' }, { label: 'Teaspoons', value: cups * 48, fmt: 'num:1' }, { label: 'Ounces', value: grams / 28.349523125, fmt: 'num:2' }, { label: 'Milliliters', value: cups * 236.588, fmt: 'num:0' }], note: 'Densities are typical spoon-and-level values; packing changes results.' };
    }
  });

  UC.add({
    id: 'shoe-size', cat: 'convert', name: 'Shoe Size Converter', glyph: 'EU',
    desc: 'US, UK, EU, Japan (cm) & Mondopoint sizes',
    keywords: 'shoe size converter us uk eu european men women kids',
    inputs: [{ id: 'sys', label: 'From', type: 'select', seg: true, options: [['usm', 'US Men'], ['usw', 'US Women'], ['uk', 'UK'], ['eu', 'EU'], ['cm', 'cm / JP']], value: 'usm' }, { id: 'size', label: 'Size', type: 'number', value: 10, step: 0.5 }],
    compute(v) {
      const toCm = { usm: (x) => (x + 22) / 3 * 2.54, usw: (x) => (x + 21) / 3 * 2.54, uk: (x) => (x + 23) / 3 * 2.54, eu: (x) => x / 1.5 - 1.5, cm: (x) => x };
      const cm = toCm[v.sys](v.size), inch = cm / 2.54;
      const r = (x) => Math.round(x * 2) / 2;
      return { results: [{ label: 'Foot length', value: cm, fmt: 'num:1', primary: true, note: 'cm · ' + F.num(inch, 2) + ' in' }, { label: 'US Men', value: r(inch * 3 - 22), fmt: 'num:1' }, { label: 'US Women', value: r(inch * 3 - 21), fmt: 'num:1' }, { label: 'UK', value: r(inch * 3 - 23), fmt: 'num:1' }, { label: 'EU', value: r(1.5 * (cm + 1.5)), fmt: 'num:1' }, { label: 'Japan / Mondopoint', value: r(cm), fmt: 'num:1', note: 'cm' }], note: 'Sizing varies by brand — always check the maker’s chart.' };
    }
  });
})(window.UC);
