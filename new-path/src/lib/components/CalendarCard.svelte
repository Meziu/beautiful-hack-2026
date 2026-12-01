<script lang="ts">
  import { CalendarPlus, Download, MapPin } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import ChoiceGroup from './ChoiceGroup.svelte';

  let {
    title = 'Screening visit',
    start,
    durationMinutes = 60,
    location = '',
    description = '',
    timeZone = 'America/New_York',
    reminderMinutes = 60,
    class: extra = ''
  }: {
    title?: string;
    start: string | Date;
    durationMinutes?: number;
    location?: string;
    description?: string;
    timeZone?: string;
    reminderMinutes?: number;
    class?: string;
  } = $props();

  const titleId = $props.id();
  const durationName = `visit-length-${titleId}`;

  const DURATION_OPTIONS = [
    { value: '30', label: '30 min' },
    { value: '60', label: '60 min' },
    { value: '90', label: '90 min' }
  ] as const;

  const REMINDER_OPTIONS = [
    { value: '15', label: '15 min' },
    { value: '60', label: '1 hour' },
    { value: '1440', label: '1 day' }
  ] as const;

  const initialReminder = untrack(() => {
    const value = String(reminderMinutes);
    return REMINDER_OPTIONS.some((option) => option.value === value) ? value : '60';
  });

  let duration = $state(untrack(() => String(durationMinutes)));
  let reminder = $state(initialReminder);
  let status = $state('');

  const startDate = $derived(new Date(start));
  const durationValue = $derived(Number(duration));
  const endDate = $derived(new Date(startDate.getTime() + durationValue * 60_000));

  const formattedDate = $derived(
    new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZone,
      timeZoneName: 'short'
    }).format(startDate)
  );

  const googleUrl = $derived.by(() => {
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: title,
      dates: `${toUtcStamp(startDate)}/${toUtcStamp(endDate)}`,
      details: description,
      location,
      ctz: timeZone
    });

    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  });

  function toUtcStamp(date: Date) {
    return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  }

  function escapeIcs(value: string) {
    return value
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\r?\n/g, '\\n');
  }

  function foldLine(line: string) {
    if (line.length <= 75) return line;

    const parts: string[] = [];
    let rest = line;

    parts.push(rest.slice(0, 75));
    rest = rest.slice(75);

    while (rest.length > 0) {
      parts.push(` ${rest.slice(0, 74)}`);
      rest = rest.slice(74);
    }

    return parts.join('\r\n');
  }

  function slugify(value: string) {
    return value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48);
  }

  function buildCalendarFile() {
    const uid = `${slugify(title) || 'event'}-${startDate.getTime()}@newpath.local`;
    const stamp = toUtcStamp(new Date());
    const reminderValue = Math.max(0, Number(reminder));

    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//NewPath//Clinical trial calendar//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${toUtcStamp(startDate)}`,
      `DTEND:${toUtcStamp(endDate)}`,
      `SUMMARY:${escapeIcs(title)}`,
      `DESCRIPTION:${escapeIcs(description)}`,
      `LOCATION:${escapeIcs(location)}`,
      'STATUS:CONFIRMED',
      'TRANSP:OPAQUE',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcs(title)}`,
      `TRIGGER:-PT${reminderValue}M`,
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR'
    ];

    return lines.map(foldLine).join('\r\n') + '\r\n';
  }

  function downloadCalendarFile() {
    const blob = new Blob([buildCalendarFile()], {
      type: 'text/calendar;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');

    anchor.href = url;
    anchor.download = `${slugify(title) || 'newpath-visit'}.ics`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    status = 'Calendar file downloaded. Open it to add the visit and its reminder.';
  }
</script>

<section
  class={['gloss-card rounded-[var(--radius-box)] p-5 sm:p-6', extra]}
  aria-labelledby={titleId}
>
  <div class="flex min-w-0 items-start gap-3">
    <span class="icon-tile" aria-hidden="true">
      <CalendarPlus size={20} />
    </span>
    <div class="min-w-0">
      <p class="eyebrow">Never miss a visit</p>
      <h2 id={titleId} class="mt-1 text-lg font-semibold tracking-tight">{title}</h2>
      <p class="mt-1 text-sm font-medium text-base-content/80">{formattedDate}</p>
    </div>
  </div>

  {#if location}
    <p class="mt-3 flex items-start gap-2 text-sm text-base-content/70">
      <MapPin class="mt-0.5 shrink-0" size={15} aria-hidden="true" />
      <span>{location}</span>
    </p>
  {/if}

  {#if description}
    <p class="mt-2 text-sm text-base-content/70">{description}</p>
  {/if}

  <div class="mt-4 grid gap-4">
    <ChoiceGroup
      legend="Visit length"
      name={durationName}
      options={DURATION_OPTIONS}
      bind:value={duration}
      hint="The Google Calendar link and the .ics file both use this length."
    />

    <ChoiceGroup
      legend="Reminder"
      name={`visit-reminder-${titleId}`}
      options={REMINDER_OPTIONS}
      bind:value={reminder}
      hint="How early to remind you. Included in the .ics file; Google uses your default settings."
    />
  </div>

  <div class="mt-4 grid gap-2 sm:grid-cols-2">
    <a
      class="btn btn-primary gloss-btn gap-2"
      href={googleUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Add ${title} to Google Calendar (opens in a new tab)`}
    >
      <CalendarPlus size={17} aria-hidden="true" />
      Google Calendar
      <span class="sr-only">(opens in a new tab)</span>
    </a>
    <button
      type="button"
      class="btn btn-outline gap-2"
      onclick={downloadCalendarFile}
      aria-label={`Download an .ics file for ${title} for Apple Calendar or Outlook`}
    >
      <Download size={17} aria-hidden="true" />
      Apple / .ics
    </button>
  </div>

  <p class="mt-2 text-xs text-base-content/60">
    Apple Calendar and Outlook use the downloaded .ics file, including the reminder you choose.
  </p>
  <p class="mt-2 min-h-5 text-sm text-success" role="status" aria-live="polite">{status}</p>
</section>
