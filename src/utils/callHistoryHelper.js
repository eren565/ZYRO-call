import {
  getCallLogsForNumbersAsync,
  isNativeCallLogAvailable,
} from '../../modules/zyro-sim-manager';
import { normalizePhone } from './contactsHelper';

/**
 * Demo/sample recent calls shared by Recent Calls tab and Contact Profile fallback mode.
 */
export const DEMO_RECENT_CALLS = [
  {
    id: '1',
    name: 'Aarav Sharma',
    number: '+91 98765 43210',
    type: 'incoming',
    dateGroup: 'Today',
    time: '10:42 AM',
    duration: '4m 18s',
    sim: 1,
    isHd: true,
  },
  {
    id: '2',
    name: 'Priya Nair',
    number: '+91 98111 22334',
    type: 'missed',
    dateGroup: 'Today',
    time: '9:15 AM',
    duration: '',
    sim: 1,
    isHd: false,
  },
  {
    id: '3',
    name: 'Kabir Mehta',
    number: '+91 98220 44556',
    type: 'outgoing',
    dateGroup: 'Today',
    time: '8:05 AM',
    duration: '1m 42s',
    sim: 2,
    isHd: true,
  },
  {
    id: '4',
    name: 'Rohan Verma',
    number: '+91 97654 11223',
    type: 'outgoing',
    dateGroup: 'Yesterday',
    time: '7:30 PM',
    duration: '12m 05s',
    sim: 1,
    isHd: true,
  },
  {
    id: '5',
    name: 'Meera Kapoor',
    number: '+91 99887 66554',
    type: 'incoming',
    dateGroup: 'Yesterday',
    time: '3:18 PM',
    duration: '2m 50s',
    sim: 2,
    isHd: false,
  },
  {
    id: '6',
    name: 'Ananya Joshi',
    number: '+91 98450 77889',
    type: 'missed',
    dateGroup: 'Yesterday',
    time: '11:12 AM',
    duration: '',
    sim: 1,
    isHd: false,
  },
  {
    id: '7',
    name: 'Vikram Patel',
    number: '+91 98980 12345',
    type: 'incoming',
    dateGroup: '26 Nov 2026',
    time: '6:40 PM',
    duration: '6m 12s',
    sim: 1,
    isHd: true,
  },
  {
    id: '8',
    name: 'Sneha Kulkarni',
    number: '+91 97300 99881',
    type: 'outgoing',
    dateGroup: '26 Nov 2026',
    time: '1:25 PM',
    duration: '3m 04s',
    sim: 2,
    isHd: false,
  },
];

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatCallTimestamp(timestampMs) {
  if (!timestampMs || Number.isNaN(Number(timestampMs))) return '';
  const date = new Date(Number(timestampMs));
  const day = String(date.getDate()).padStart(2, '0');
  const month = MONTHS_SHORT[date.getMonth()] || '';
  const year = date.getFullYear();
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const meridiem = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  const hh = String(hours).padStart(2, '0');
  return `${day} ${month} ${year}, ${hh}:${minutes} ${meridiem}`;
}

export function formatCallDurationClock(durationSeconds) {
  const sec = Number(durationSeconds);
  if (!Number.isFinite(sec) || sec <= 0) return '';
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = Math.floor(sec % 60);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function formatDemoDurationToClock(durationText) {
  if (!durationText || typeof durationText !== 'string') return '';
  const minMatch = durationText.match(/(\d+)\s*m/i);
  const secMatch = durationText.match(/(\d+)\s*s/i);
  if (!minMatch && !secMatch) return durationText;
  const mins = minMatch ? Number(minMatch[1]) : 0;
  const secs = secMatch ? Number(secMatch[1]) : 0;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Loads Recent Calls for a specific contact:
 * - In Production native builds (with READ_CALL_LOG): returns real Android CallLog entries.
 * - Otherwise (Expo Go / Demo mode): returns matching entries from DEMO_RECENT_CALLS without fabricating unrelated records.
 */
export async function loadContactRecentCalls(contactId, phones = []) {
  const rawNumbers = (phones || []).map((p) => p?.number).filter(Boolean);
  const targetKeys = new Set(
    rawNumbers
      .map((n) => {
        const { digits, localDigits } = normalizePhone(n);
        return localDigits || digits;
      })
      .filter(Boolean)
  );

  if (isNativeCallLogAvailable() && rawNumbers.length > 0) {
    const nativeRes = await getCallLogsForNumbersAsync(rawNumbers, 20);
    if (nativeRes.supported && nativeRes.permissionGranted) {
      return {
        source: 'native',
        permissionGranted: true,
        calls: nativeRes.calls.map((c) => ({
          id: String(c.id),
          type: c.type || 'incoming',
          number: c.number || rawNumbers[0] || '',
          dateTimeLabel: formatCallTimestamp(c.timestamp),
          simLabel: c.sim ? `SIM ${c.sim}` : 'SIM 1',
          durationLabel:
            c.type === 'missed'
              ? ''
              : formatCallDurationClock(c.durationSeconds),
        })),
      };
    }

    if (nativeRes.supported && !nativeRes.permissionGranted) {
      return {
        source: 'permission-needed',
        permissionGranted: false,
        calls: [],
      };
    }
  }

  const demoMatches = DEMO_RECENT_CALLS.filter((entry) => {
    if (contactId && entry.contactId && entry.contactId === contactId) {
      return true;
    }
    const { digits, localDigits } = normalizePhone(entry.number || '');
    const key = localDigits || digits;
    return key ? targetKeys.has(key) : false;
  }).map((entry) => ({
    id: `demo-${entry.id}`,
    type: entry.type || 'incoming',
    number: entry.number,
    dateTimeLabel: `${entry.dateGroup}, ${entry.time}`,
    simLabel: entry.sim ? `SIM ${entry.sim}` : 'SIM 1',
    durationLabel:
      entry.type === 'missed'
        ? ''
        : formatDemoDurationToClock(entry.duration),
  }));

  return {
    source: 'demo',
    permissionGranted: true,
    calls: demoMatches,
  };
}
