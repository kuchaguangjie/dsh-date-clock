/**
 * Browser half of the date-clock bundle: appends a compact clock to the
 * session header's right-hand utility row and keeps it in sync with the local clock.
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-date-clock',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'date-clock';

    const zh = {
      'month.1': '1月',
      'month.2': '2月',
      'month.3': '3月',
      'month.4': '4月',
      'month.5': '5月',
      'month.6': '6月',
      'month.7': '7月',
      'month.8': '8月',
      'month.9': '9月',
      'month.10': '10月',
      'month.11': '11月',
      'month.12': '12月',
      'weekday.0': '周日',
      'weekday.1': '周一',
      'weekday.2': '周二',
      'weekday.3': '周三',
      'weekday.4': '周四',
      'weekday.5': '周五',
      'weekday.6': '周六',
      'date.format': '{month}{day}日',
      'date.full': '{year}年{month}{day}日',
      'holiday.newYear': '元旦',
      'holiday.springFestival': '春节',
      'holiday.springFestivalEve': '除夕',
      'holiday.qingming': '清明节',
      'holiday.laborDay': '劳动节',
      'holiday.dragonBoat': '端午节',
      'holiday.midAutumn': '中秋节',
      'holiday.nationalDay': '国庆节',
      'holiday.nationalDayMidAutumn': '国庆节·中秋节',
    };

    const en = {
      'month.1': 'Jan',
      'month.2': 'Feb',
      'month.3': 'Mar',
      'month.4': 'Apr',
      'month.5': 'May',
      'month.6': 'Jun',
      'month.7': 'Jul',
      'month.8': 'Aug',
      'month.9': 'Sep',
      'month.10': 'Oct',
      'month.11': 'Nov',
      'month.12': 'Dec',
      'weekday.0': 'Sun',
      'weekday.1': 'Mon',
      'weekday.2': 'Tue',
      'weekday.3': 'Wed',
      'weekday.4': 'Thu',
      'weekday.5': 'Fri',
      'weekday.6': 'Sat',
      'date.format': '{month} {day}',
      'date.full': '{month} {day}, {year}',
      'holiday.newYear': "New Year's Day",
      'holiday.springFestival': 'Spring Festival',
      'holiday.springFestivalEve': 'Spring Festival Eve',
      'holiday.qingming': 'Qingming Festival',
      'holiday.laborDay': 'Labor Day',
      'holiday.dragonBoat': 'Dragon Boat Festival',
      'holiday.midAutumn': 'Mid-Autumn Festival',
      'holiday.nationalDay': 'National Day',
      'holiday.nationalDayMidAutumn': 'National Day & Mid-Autumn Festival',
    };

    /**
     * Official State Council holiday arrangements for 2025–2027. Dates are
     * inclusive local calendar days (MM-DD) within the stated year.
     * Sources: gov.cn notices 国办发明电〔2024〕12号, 〔2025〕7号, 〔2026〕10号.
     */
    const HOLIDAY_SCHEDULES = {
      2025: [
        { from: '01-01', to: '01-01', name: 'newYear' },
        { from: '01-28', to: '02-04', name: 'springFestival' },
        { from: '04-04', to: '04-06', name: 'qingming' },
        { from: '05-01', to: '05-05', name: 'laborDay' },
        { from: '05-31', to: '06-02', name: 'dragonBoat' },
        { from: '10-01', to: '10-08', name: 'nationalDayMidAutumn' },
      ],
      2026: [
        { from: '01-01', to: '01-03', name: 'newYear' },
        { from: '02-15', to: '02-23', name: 'springFestival' },
        { from: '04-04', to: '04-06', name: 'qingming' },
        { from: '05-01', to: '05-05', name: 'laborDay' },
        { from: '06-19', to: '06-21', name: 'dragonBoat' },
        { from: '09-25', to: '09-27', name: 'midAutumn' },
        { from: '10-01', to: '10-07', name: 'nationalDay' },
      ],
      2027: [
        { from: '01-01', to: '01-03', name: 'newYear' },
        { from: '02-05', to: '02-13', name: 'springFestival' },
        { from: '04-03', to: '04-05', name: 'qingming' },
        { from: '05-01', to: '05-05', name: 'laborDay' },
        { from: '06-09', to: '06-09', name: 'dragonBoat' },
        { from: '09-15', to: '09-15', name: 'midAutumn' },
        { from: '10-01', to: '10-07', name: 'nationalDay' },
      ],
    };

    /**
     * Lunar festival dates for the statutory fallback: [Spring Festival day 1,
     * Dragon Boat day 5/5, Mid-Autumn day 8/15] as local YYYY-MM-DD strings.
     * Generated offline with lunar-ts 1.0.1; no lunar library is loaded here.
     */
    const LUNAR_FESTIVALS = {
      2025: ['2025-01-29', '2025-05-31', '2025-10-06'],
      2026: ['2026-02-17', '2026-06-19', '2026-09-25'],
      2027: ['2027-02-06', '2027-06-09', '2027-09-15'],
      2028: ['2028-01-26', '2028-05-28', '2028-10-03'],
      2029: ['2029-02-13', '2029-06-16', '2029-09-22'],
      2030: ['2030-02-03', '2030-06-05', '2030-09-12'],
      2031: ['2031-01-23', '2031-06-24', '2031-10-01'],
      2032: ['2032-02-11', '2032-06-12', '2032-09-19'],
      2033: ['2033-01-31', '2033-06-01', '2033-09-08'],
      2034: ['2034-02-19', '2034-06-20', '2034-09-27'],
      2035: ['2035-02-08', '2035-06-10', '2035-09-16'],
      2036: ['2036-01-28', '2036-05-30', '2036-10-04'],
      2037: ['2037-02-15', '2037-06-18', '2037-09-24'],
      2038: ['2038-02-04', '2038-06-07', '2038-09-13'],
      2039: ['2039-01-24', '2039-05-27', '2039-10-02'],
      2040: ['2040-02-12', '2040-06-14', '2040-09-20'],
      2041: ['2041-02-01', '2041-06-03', '2041-09-10'],
      2042: ['2042-01-22', '2042-06-22', '2042-09-28'],
      2043: ['2043-02-10', '2043-06-11', '2043-09-17'],
      2044: ['2044-01-30', '2044-05-31', '2044-10-05'],
      2045: ['2045-02-17', '2045-06-19', '2045-09-25'],
      2046: ['2046-02-06', '2046-06-08', '2046-09-15'],
      2047: ['2047-01-26', '2047-05-29', '2047-10-04'],
      2048: ['2048-02-14', '2048-06-15', '2048-09-22'],
      2049: ['2049-02-02', '2049-06-04', '2049-09-11'],
      2050: ['2050-01-23', '2050-06-23', '2050-09-30'],
      2051: ['2051-02-11', '2051-06-13', '2051-09-19'],
      2052: ['2052-02-01', '2052-06-01', '2052-09-07'],
      2053: ['2053-02-19', '2053-06-20', '2053-09-26'],
      2054: ['2054-02-08', '2054-06-10', '2054-09-16'],
      2055: ['2055-01-28', '2055-05-30', '2055-10-05'],
      2056: ['2056-02-15', '2056-06-17', '2056-09-24'],
      2057: ['2057-02-04', '2057-06-06', '2057-09-13'],
      2058: ['2058-01-24', '2058-06-25', '2058-10-02'],
      2059: ['2059-02-12', '2059-06-14', '2059-09-21'],
      2060: ['2060-02-02', '2060-06-03', '2060-09-09'],
      2061: ['2061-01-21', '2061-06-22', '2061-09-28'],
      2062: ['2062-02-09', '2062-06-11', '2062-09-17'],
      2063: ['2063-01-29', '2063-06-01', '2063-10-06'],
      2064: ['2064-02-17', '2064-06-19', '2064-09-25'],
      2065: ['2065-02-05', '2065-06-08', '2065-09-15'],
      2066: ['2066-01-26', '2066-05-28', '2066-10-03'],
      2067: ['2067-02-14', '2067-06-16', '2067-09-23'],
      2068: ['2068-02-03', '2068-06-04', '2068-09-11'],
      2069: ['2069-01-23', '2069-06-23', '2069-09-29'],
      2070: ['2070-02-11', '2070-06-13', '2070-09-19'],
      2071: ['2071-01-31', '2071-06-02', '2071-09-08'],
      2072: ['2072-02-19', '2072-06-20', '2072-09-26'],
      2073: ['2073-02-07', '2073-06-10', '2073-09-16'],
      2074: ['2074-01-27', '2074-05-30', '2074-10-05'],
      2075: ['2075-02-15', '2075-06-17', '2075-09-24'],
      2076: ['2076-02-05', '2076-06-06', '2076-09-12'],
      2077: ['2077-01-24', '2077-06-24', '2077-10-01'],
      2078: ['2078-02-12', '2078-06-14', '2078-09-20'],
      2079: ['2079-02-02', '2079-06-04', '2079-09-10'],
      2080: ['2080-01-22', '2080-06-22', '2080-09-28'],
      2081: ['2081-02-09', '2081-06-11', '2081-09-17'],
      2082: ['2082-01-29', '2082-06-01', '2082-10-06'],
      2083: ['2083-02-17', '2083-06-19', '2083-09-26'],
      2084: ['2084-02-06', '2084-06-07', '2084-09-14'],
      2085: ['2085-01-26', '2085-05-27', '2085-10-03'],
      2086: ['2086-02-14', '2086-06-15', '2086-09-22'],
      2087: ['2087-02-03', '2087-06-05', '2087-09-11'],
      2088: ['2088-01-24', '2088-06-23', '2088-09-29'],
      2089: ['2089-02-10', '2089-06-13', '2089-09-18'],
      2090: ['2090-01-30', '2090-06-02', '2090-09-08'],
      2091: ['2091-02-18', '2091-06-21', '2091-09-27'],
      2092: ['2092-02-07', '2092-06-09', '2092-09-16'],
      2093: ['2093-01-27', '2093-05-29', '2093-10-05'],
      2094: ['2094-02-15', '2094-06-17', '2094-09-24'],
      2095: ['2095-02-05', '2095-06-06', '2095-09-13'],
      2096: ['2096-01-25', '2096-06-24', '2096-09-30'],
      2097: ['2097-02-12', '2097-06-14', '2097-09-20'],
      2098: ['2098-02-01', '2098-06-04', '2098-09-09'],
      2099: ['2099-01-21', '2099-06-23', '2099-09-29'],
      2100: ['2100-02-09', '2100-06-12', '2100-09-18'],
    };

    const pad2 = n => String(n).padStart(2, '0');

    function dateKey(date) {
      return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
    }

    function monthDayKey(month, day) {
      return `${pad2(month)}-${pad2(day)}`;
    }

    function parseLocalDate(key) {
      const [year, month, day] = key.split('-').map(Number);
      return new Date(year, month - 1, day, 12);
    }

    function addDays(date, days) {
      return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12);
    }

    /** Qingming is the 5th solar term; this approximation covers 2000–2099. */
    function qingmingDay(year) {
      if (year < 2000 || year > 2099) return null;
      const y = year % 100;
      return Math.floor(y * 0.2422 + 4.81) - Math.floor(y / 4);
    }

    function scheduledHoliday(year, date) {
      const schedule = HOLIDAY_SCHEDULES[year];
      if (schedule === undefined) return undefined;
      const key = monthDayKey(date.getMonth() + 1, date.getDate());
      for (const range of schedule) {
        if (key >= range.from && key <= range.to) {
          if (range.name === 'springFestival' && isSpringFestivalEve(year, date)) {
            return 'springFestivalEve';
          }
          return range.name;
        }
      }
      return null;
    }

    function isSpringFestivalEve(year, date) {
      const festivals = LUNAR_FESTIVALS[year];
      if (festivals === undefined) return false;
      const eve = addDays(parseLocalDate(festivals[0]), -1);
      return dateKey(eve) === dateKey(date);
    }

    function inferredHoliday(year, date) {
      const month = date.getMonth() + 1;
      const day = date.getDate();
      const key = dateKey(date);
      const festivals = LUNAR_FESTIVALS[year];
      if (festivals !== undefined) {
        const spring = parseLocalDate(festivals[0]);
        if (isSpringFestivalEve(year, date)) return 'springFestivalEve';
        if (key === dateKey(spring)
          || key === dateKey(addDays(spring, 1))
          || key === dateKey(addDays(spring, 2))) {
          return 'springFestival';
        }
        if (key === festivals[1]) return 'dragonBoat';
        if (key === festivals[2]) {
          if (month === 10 && day >= 1 && day <= 3) return 'nationalDayMidAutumn';
          return 'midAutumn';
        }
      }
      if (month === 1 && day === 1) return 'newYear';
      if (month === 4 && day === qingmingDay(year)) return 'qingming';
      if (month === 5 && day >= 1 && day <= 2) return 'laborDay';
      if (month === 10 && day >= 1 && day <= 3) return 'nationalDay';
      return null;
    }

    /**
     * Resolve the holiday name key for one calendar day, or null on a normal day.
     * Official schedules win over the inferred statutory rules.
     */
    function holidayOn(date) {
      const year = date.getFullYear();
      const scheduled = scheduledHoliday(year, date);
      if (scheduled !== undefined) return scheduled;
      return inferredHoliday(year, date);
    }

    function formatTime(date) {
      return `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
    }

    function buildModel(date, t) {
      const year = date.getFullYear();
      const month = date.getMonth() + 1;
      const day = date.getDate();
      const monthLabel = t(`month.${month}`);
      const dateLabel = t('date.format', { month: monthLabel, day });
      const fullDateLabel = t('date.full', { year, month: monthLabel, day });
      const weekdayLabel = t(`weekday.${date.getDay()}`);
      const timeLabel = formatTime(date);
      const holidayKey = holidayOn(date);
      const holidayLabel = holidayKey === null
        ? null
        : t(`holiday.${holidayKey}`);
      return {
        year,
        month,
        day,
        dateLabel,
        fullDateLabel,
        weekdayLabel,
        timeLabel,
        holidayKey,
        holidayLabel,
      };
    }

    const ROOT_STYLE = {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '8px',
      flex: 'none',
      color: 'var(--dsw-alias-label-secondary)',
      fontFamily: 'inherit',
      fontSize: '12px',
      lineHeight: '18px',
      whiteSpace: 'nowrap',
    };
    const DATE_STYLE = {
      flex: 'none',
    };
    const TIME_STYLE = {
      flex: 'none',
      color: 'var(--dsw-alias-label-primary)',
      fontWeight: 600,
      fontVariantNumeric: 'tabular-nums',
      letterSpacing: '0.02em',
    };
    const HOLIDAY_STYLE = {
      flex: 'none',
      display: 'inline-flex',
      alignItems: 'center',
      gap: '4px',
      height: '18px',
      padding: '0 6px',
      borderRadius: '999px',
      background: 'var(--dsw-alias-bg-layer-2)',
      border: '0.5px solid var(--dsw-alias-border-l2)',
      color: 'var(--dsw-alias-brand-primary)',
      fontWeight: 500,
    };
    const DOT_STYLE = {
      display: 'inline-block',
      width: '5px',
      height: '5px',
      borderRadius: '50%',
      background: 'var(--dsw-alias-brand-primary)',
    };

    function DateClock({ t }) {
      const [now, setNow] = React.useState(() => new Date());
      React.useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(timer);
      }, []);
      const model = buildModel(now, t);
      return h('div', {
        style: ROOT_STYLE,
        'data-date-clock': '',
        'data-date-clock-holiday': model.holidayKey ?? undefined,
      },
      h('span', { style: DATE_STYLE, title: model.fullDateLabel }, `${model.dateLabel} ${model.weekdayLabel}`),
      h('time', { dateTime: now.toISOString(), style: TIME_STYLE }, model.timeLabel),
      model.holidayLabel === null
        ? null
        : h('span', { style: HOLIDAY_STYLE },
          h('span', { style: DOT_STYLE, 'aria-hidden': true }),
          model.holidayLabel));
    }

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'date-clock: dictionaries');
      ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
        name: 'conversation.session.header.utilities',
        id: 'date-clock',
        order: 100,
        locale: NS,
      }, DateClock));
    }

    return {
      inject: ['slots', 'locale'],
      apply,
      // Pure helpers exposed for the offline test script; the slot system ignores them.
      internals: { buildModel, holidayOn },
    };
  },
});
