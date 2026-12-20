import { ImagePathAndAltText } from "../shared.constants";
import { BEGINNING_OF_FEBRUARY, END_OF_FEBRUARY, FEBRUARY_FAVICON, LIMIT_OF_FEBRUARY_FORESIGHT_KEY, LIMITLESS } from "./time.februaryConstants";
import { BEGINNING_OF_JANUARY, Day, JANUARY_FAVICON, JANUARY_SCHEDULE, Time, TimeForDay, TIMES } from "./time.januaryConstants";
import { FAVICON_LINK_IDS, TIME_DELIBERATELY_SET_KEY, WindowWithClock } from "./time.sharedConstants";

export function setMaxTime(time: string) {
  localStorage.setItem(LIMIT_OF_FEBRUARY_FORESIGHT_KEY, time);
}

function setCanVisitNightOrOut(canVisitNightOrOutValue: boolean) {
  localStorage.setItem(TIME_DELIBERATELY_SET_KEY, `${canVisitNightOrOutValue}`);
}

export function canVisitNightOrOut(): boolean {
  const canVisitNightString = localStorage.getItem(TIME_DELIBERATELY_SET_KEY);
  return canVisitNightString === 'true';
}

export function isValidTime(time?: Date): boolean {
  const timestamp = time?.getTime();
  const limitOfFebruaryForesight = getLimitOfFebruaryForesight();
  if (limitOfFebruaryForesight === LIMITLESS) {
    return !!timestamp && timestamp <= END_OF_FEBRUARY && timestamp >= BEGINNING_OF_JANUARY;
  } 
  const numericLimit = parseInt(limitOfFebruaryForesight ?? '', 10);
  return !!timestamp && timestamp <= numericLimit && timestamp >= BEGINNING_OF_JANUARY;
}

function changeLinkHref(path: ImagePathAndAltText, link: HTMLElement | null) {
  if (!link) {
    return;
  }
  (link as HTMLLinkElement).setAttribute('href', path.path.href);
}

function showFaviconForMonth(month: number) {
  switch (month) {
    case 1:
      changeLinkHref(FEBRUARY_FAVICON.faviconMain, document.getElementById(FAVICON_LINK_IDS.faviconMain));
      changeLinkHref(FEBRUARY_FAVICON.appleTouchIcon, document.getElementById(FAVICON_LINK_IDS.appleTouchIcon));
      changeLinkHref(FEBRUARY_FAVICON.faviconMedium, document.getElementById(FAVICON_LINK_IDS.faviconMedium));
      changeLinkHref(FEBRUARY_FAVICON.faviconSmall, document.getElementById(FAVICON_LINK_IDS.faviconSmall));
      changeLinkHref(FEBRUARY_FAVICON.webmanifest, document.getElementById(FAVICON_LINK_IDS.webmanifest));
      break;
    case 0:
      changeLinkHref(JANUARY_FAVICON.faviconMain, document.getElementById(FAVICON_LINK_IDS.faviconMain));
      changeLinkHref(JANUARY_FAVICON.appleTouchIcon, document.getElementById(FAVICON_LINK_IDS.appleTouchIcon));
      changeLinkHref(JANUARY_FAVICON.faviconMedium, document.getElementById(FAVICON_LINK_IDS.faviconMedium));
      changeLinkHref(JANUARY_FAVICON.faviconSmall, document.getElementById(FAVICON_LINK_IDS.faviconSmall));
      changeLinkHref(JANUARY_FAVICON.webmanifest, document.getElementById(FAVICON_LINK_IDS.webmanifest));
      break;
    default:
      // Fallback to January assets
      changeLinkHref(JANUARY_FAVICON.faviconMain, document.getElementById(FAVICON_LINK_IDS.faviconMain));
      changeLinkHref(JANUARY_FAVICON.appleTouchIcon, document.getElementById(FAVICON_LINK_IDS.appleTouchIcon));
      changeLinkHref(JANUARY_FAVICON.faviconMedium, document.getElementById(FAVICON_LINK_IDS.faviconMedium));
      changeLinkHref(JANUARY_FAVICON.faviconSmall, document.getElementById(FAVICON_LINK_IDS.faviconSmall));
      changeLinkHref(JANUARY_FAVICON.webmanifest, document.getElementById(FAVICON_LINK_IDS.webmanifest));
  }
}

// This can be called in various ways:
// Once a second while you stay In
// When you finish a poem and you're Out
// Or if you set it yourself from the laptop
// Of course, if you're willing to convert times to and from numerical timestamps,
// You can do this in your own localstorage or via a query param as well
export function setTime(time: Date, { precision }: { precision: 'minute' | 'day' | 'drift'}) {
  if (isValidTime(time)) {
    if (getTime().getMonth() !== time.getMonth()) {
      showFaviconForMonth(time.getMonth());
    }
    localStorage.setItem('evernostianNow', `${time.getTime()}`);
    const isJanuary = time.getMonth() === 0;
    // should be able to visit Cloudy/Out (infinite in January) or Night (long)
    // if you are trying to (precision: 'minute')
    // if you just came back from these times 
    // or blundered into them through the passing of time
    // in Jennie's Room (precision: 'drift') or the February calendar (precision: 'day')
    // better to skip
    // skipping itself leaves the precision 'drift'
    if (isJanuary) {
      setCanVisitNightOrOut(precision === 'minute');
    }
  }
}
// the time stored in your browser's localStorage, or, failing that,
// (if you've cleared localStorage or this is your first time)
// Jan 1 2024
export function getTime(): Date {
  const startDate = new Date(BEGINNING_OF_FEBRUARY);
  const evernostianNow = parseInt(localStorage.getItem('evernostianNow') ?? '');
  return evernostianNow ? new Date(evernostianNow) : startDate;
}

// Time only advances autonomously in January while you're inside
// February time advances when you achieve goals
export function advanceTimeBy(minutes: number) {
  const oldTime = getTime();
  const newTime = new Date(oldTime.valueOf() + 60000 * minutes);
  let precision: 'drift' | 'minute' | 'day'; 
  if (timeOfDayFromDate(newTime) === timeOfDayFromDate(oldTime)) {
    precision = canVisitNightOrOut() ? 'minute' : 'drift';
  } else {
    precision = 'drift';
  }

  if (isValidTime(newTime) && newTime.getTime() < BEGINNING_OF_FEBRUARY) {
    setTime(new Date(getTime().valueOf() + 60000 * minutes), { precision })
  } else {
    setTime(new Date(BEGINNING_OF_FEBRUARY), { precision });
    stopTime();
  }
}

export function setTimeFromQuery(query: URLSearchParams) {
  const evernostianNowStringFromQuery = query.get('time');
  const evernostianNowTimestamp = parseInt(evernostianNowStringFromQuery ?? '');
  // should never be falsy, aka 0, aka the epoch, because this creation does not go that far back in time
  if (evernostianNowTimestamp) {
    // Setting the time by typing the timestamp manually should allow visiting Out and night
    // Setting the time automatically on returning to in from out should not
    // The presence of canPlay, the other query param that Out sets when sending you In
    // is a rough indicator that the timestamp was not typed
    setTime(new Date(evernostianNowTimestamp), { precision: !!query.get('canPlay') ? 'drift' : 'minute' });
  } else {
    setTime(getTime(), { precision: 'drift' });
  }
}

// Starts advancing time at a rate of one minute per minute if it's still January :)
export function startTime() {
  const time = getTime();
  if (time.getTime() < BEGINNING_OF_FEBRUARY) {
    if (!(window as WindowWithClock).clock) {
      (window as WindowWithClock).clock = setInterval(() => {
        advanceTimeBy(1);
      }, 60000);
    }
  }
  showFaviconForMonth(time.getMonth());
}

// Less necessary now that Out lives in its own codebase
// but a good option to have for all that :).
// Even so, time is reasonably linear while you're In.
export function stopTime() {
  clearInterval((window as WindowWithClock).clock);
  delete((window as WindowWithClock).clock);
}

/// Boring bits; don't look too closely 
export function timestampForTimeOnDate(timestamp: number, hours: number, minutes: number): number {
  const newDate = new Date(timestamp);
  newDate.setHours(hours);
  newDate.setMinutes(minutes);
  newDate.setSeconds(0);
  return newDate.getTime();
}

export function month(time?: Date): number {
  return time?.getMonth() ?? getTime().getMonth();
}

export function dayOfTheMonth(time?: Date): number {
  return time?.getDate() ?? getTime().getDate();
}
export function timeOfDayFromDate(time?: Date): Time {
  const zeroIndexedDay = dayOfTheMonth(time) - 1;
  const evernostianNow = time?.getTime() ?? getTime().getTime();
  const dawnBegins = timestampForTimeOnDate(evernostianNow, JANUARY_SCHEDULE[zeroIndexedDay].dawn.hours, JANUARY_SCHEDULE[zeroIndexedDay].dawn.minutes);
  const sunriseBegins = timestampForTimeOnDate(evernostianNow, JANUARY_SCHEDULE[zeroIndexedDay].sunrise.hours, JANUARY_SCHEDULE[zeroIndexedDay].sunrise.minutes);
  const morningBegins = timestampForTimeOnDate(evernostianNow, JANUARY_SCHEDULE[zeroIndexedDay].morning.hours, JANUARY_SCHEDULE[zeroIndexedDay].morning.minutes);
  const middayBegins = timestampForTimeOnDate(evernostianNow, JANUARY_SCHEDULE[zeroIndexedDay].midday.hours, JANUARY_SCHEDULE[zeroIndexedDay].midday.minutes);
  const afternoonBegins = timestampForTimeOnDate(evernostianNow, JANUARY_SCHEDULE[zeroIndexedDay].afternoon.hours, JANUARY_SCHEDULE[zeroIndexedDay].afternoon.minutes);
  const sunsetBegins = timestampForTimeOnDate(evernostianNow, JANUARY_SCHEDULE[zeroIndexedDay].sunset.hours, JANUARY_SCHEDULE[zeroIndexedDay].sunset.minutes);
  const duskBegins = timestampForTimeOnDate(evernostianNow, JANUARY_SCHEDULE[zeroIndexedDay].dusk.hours, JANUARY_SCHEDULE[zeroIndexedDay].dusk.minutes);
  const nightBegins = timestampForTimeOnDate(evernostianNow, JANUARY_SCHEDULE[zeroIndexedDay].night.hours, JANUARY_SCHEDULE[zeroIndexedDay].night.minutes);

  if (evernostianNow - nightBegins >= 0) {
    return TIMES[8];
  }
  if (evernostianNow - duskBegins >= 0) {
    return TIMES[7];
  }
  if (evernostianNow - sunsetBegins >= 0) {
    return TIMES[6];
  }
  if(evernostianNow - afternoonBegins >= 0) {
    return TIMES[5];
  }
  if (evernostianNow - middayBegins >= 0) {
    return TIMES[4];
  }
  if (evernostianNow - morningBegins >= 0) {
    return TIMES[3];
  }
  if (evernostianNow - sunriseBegins >= 0) {
    return TIMES[2];
  }
  if (evernostianNow - dawnBegins >= 0) {
    return TIMES[1];
  }
  return TIMES[0];
}

// Will expand to include February
export function goToNextTimeOfDay() {
  const time = timeOfDayFromDate()
  const currentDay = dayOfTheMonth();
  const nextIndex = TIMES.indexOf(time) + 1;
  if (nextIndex === TIMES.length) {
    if (currentDay + 1 > 31) {
      // February begins
      setTime(new Date(BEGINNING_OF_FEBRUARY), { precision: 'drift' }); 
    } else {
      setTime(new Date(2024, 0, currentDay + 1),{ precision: 'drift' });
    }
  } else {
    const nextTimeOfDay = TIMES[nextIndex]
    const nextTimeOfDayInSchedule = JANUARY_SCHEDULE[currentDay - 1][nextTimeOfDay.name]
    const nextTime = new Date(2024, 0, currentDay, nextTimeOfDayInSchedule.hours, nextTimeOfDayInSchedule.minutes);
    setTime(nextTime, { precision: 'drift' });
  }
}

// Making it harder to get trapped Out in the clouds or the night
export function goToNextKindOfWeather() {
  if (month() === 0) {
    const time = timeOfDayFromDate();
    const currentDay = dayOfTheMonth();
    const oldWeather = JANUARY_SCHEDULE[currentDay - 1][time.name].weather;
    let newWeather = oldWeather;
    while (newWeather === oldWeather) {
      goToNextTimeOfDay();
      if (month() !== 0) {
        break;
      } 
      const newTime = timeOfDayFromDate();
      const newDay = dayOfTheMonth();
      newWeather = JANUARY_SCHEDULE[newDay - 1][newTime.name].weather;
    }
  }
}

// Sunrise and sunset are real for a particular place in the US
export function scheduleForNow(): TimeForDay {
  return JANUARY_SCHEDULE[dayOfTheMonth() - 1][timeOfDayFromDate().name];
}

export function previousTime(time: Time): Time {
  const currentIndex = TIMES.indexOf(time);
  const previousIndex = currentIndex - 1 < 0 ? TIMES.length - 1 : currentIndex - 1;
  return TIMES[previousIndex];
}

export function getLimitOfFebruaryForesight(): string | null {
  return localStorage.getItem(LIMIT_OF_FEBRUARY_FORESIGHT_KEY);
}

export function lastValidTime(): number {
  const limitOfFebruaryForesight = getLimitOfFebruaryForesight();
  const numericLimit = parseInt(limitOfFebruaryForesight ?? '', 10);
  if (numericLimit) {
    return numericLimit
  }
  if (limitOfFebruaryForesight === 'limitless') {
    return END_OF_FEBRUARY;
  }
  console.error('invalid limit of February foresight', limitOfFebruaryForesight);
  return END_OF_FEBRUARY;
}