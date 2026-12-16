/**
 * Musterdaten für die Testfassung als Claude-Artefakt und die Vorschau unter vorschau/ (__MUSTER__):
 * beim ersten Öffnen ein paar Bücher mit Erkenntnissen, Dienste um den Advent 2026,
 * eine Predigtreihe und das Notizbuch, dazu der Prediger eingeschaltet.
 * Feste Kennungen und Zeiten: ein zweites Einspielen ändert nichts. In der App nie dabei.
 */
import { importBackup } from './db';
import { BACKUP_FORMAT, type Backup, type Book, type Insight } from './model';
import type { Dienst, Reihe } from './prediger';
import { setPrediger } from './predigerFlag';

const FLAG = 'hl:muster';
const T = '2026-12-16T07:00:00.000Z';

function book(id: string, title: string, author: string, status: Book['status'], note: string, createdAt: string): Book {
  const b: Book = { id, title, author, status, note, createdAt, updatedAt: T };
  if (status === 'read') b.finishedAt = createdAt;
  return b;
}

function insight(id: string, bookId: string, title: string, html: string, createdAt: string, pinned = false): Insight {
  return { id, bookId, title, html, pinned, createdAt, updatedAt: T };
}

function dienst(d: Partial<Dienst> & Pick<Dienst, 'id' | 'art' | 'date' | 'text'>): Dienst {
  return {
    time: d.art === 'bibelstunde' ? '19:30' : '10:00',
    ort: 'Bethel',
    titel: '',
    lieder: '',
    absprache: '',
    notizen: '',
    html: '',
    createdAt: '2026-11-02T09:00:00.000Z',
    updatedAt: T,
    ...d,
  };
}

const BOOKS: Book[] = [
  book('m-nachfolge', 'Nachfolge', 'Dietrich Bonhoeffer', 'reading', 'Zum zweiten Mal, diesmal mit Bleistift.', '2026-10-04T18:00:00.000Z'),
  book('m-walther', 'Die rechte Unterscheidung von Gesetz und Evangelium', 'C. F. W. Walther', 'reading', 'Abendvorträge in St. Louis, 1884/85.', '2026-11-10T18:00:00.000Z'),
  book('m-freiheit', 'Von der Freiheit eines Christenmenschen', 'Martin Luther', 'read', '', '2026-09-12T18:00:00.000Z'),
  book('m-gemeinsam', 'Gemeinsames Leben', 'Dietrich Bonhoeffer', 'read', 'Für die Bibelstunden im Frühjahr.', '2026-08-20T18:00:00.000Z'),
  book('m-spurgeon', 'Ratschläge für Prediger', 'Charles H. Spurgeon', 'reading', '', '2026-11-28T18:00:00.000Z'),
  book('m-kreuz', 'Das Kreuz', 'John Stott', 'wish', 'Empfohlen von Bruder Martin.', '2026-12-01T18:00:00.000Z'),
];

const INSIGHTS: Insight[] = [
  insight(
    'm-i1',
    'm-nachfolge',
    'Billige Gnade',
    '<blockquote data-page=""><p>Billige Gnade ist der Todfeind unserer Kirche. Unser Kampf geht heute um die teure Gnade.</p></blockquote><p>Billige Gnade ist Gnade ohne Nachfolge, ohne Kreuz. Gnade, die nichts kostet, weil sie mich nicht ruft.</p><p>Für die Predigt: nicht gegen die Gnade predigen, sondern gegen ihre Verbilligung. Das Evangelium bleibt geschenkt.</p>',
    '2026-12-12T21:10:00.000Z',
    true,
  ),
  insight(
    'm-i2',
    'm-nachfolge',
    'Glauben und Gehorsam',
    '<blockquote data-page=""><p>Nur der Glaubende ist gehorsam, und nur der Gehorsame glaubt.</p></blockquote><p>Beide Sätze gehören zusammen; jeder für sich wird falsch. Der erste schützt vor Werkgerechtigkeit, der zweite vor billiger Gnade.</p>',
    '2026-12-03T20:30:00.000Z',
  ),
  insight(
    'm-i3',
    'm-walther',
    'Zwei Lehren',
    '<p>Walthers erste These: Die ganze Schrift besteht aus zwei grundverschiedenen Lehren, <b>Gesetz</b> und <b>Evangelium</b>. Beide sind Gottes Wort, aber sie tun Verschiedenes.</p><ul><li>Das Gesetz sagt, was wir tun sollen, und deckt die Sünde auf.</li><li>Das Evangelium sagt, was Gott getan hat, und schenkt Vergebung.</li></ul><p>Frage an jede Predigt: Wo vermische ich beides? Wo höre ich mit dem Gesetz auf?</p>',
    '2026-11-24T19:45:00.000Z',
    true,
  ),
  insight(
    'm-i4',
    'm-walther',
    'Der Trost gehört den Erschrockenen',
    '<p>Das Evangelium nicht den Sicheren predigen und das Gesetz nicht den Zerschlagenen. Wer schon am Boden liegt, braucht kein weiteres Gesetz, sondern Christus.</p><p>Für das Seniorenheim: nicht mahnen, trösten.</p>',
    '2026-12-08T19:00:00.000Z',
  ),
  insight(
    'm-i5',
    'm-freiheit',
    'Herr und Knecht',
    '<blockquote data-page=""><p>Ein Christenmensch ist ein freier Herr über alle Dinge und niemand untertan. Ein Christenmensch ist ein dienstbarer Knecht aller Dinge und jedermann untertan.</p></blockquote><p>Frei durch den Glauben, gebunden durch die Liebe. Passt zu <span class="bib">Philipper 2,5–8</span>.</p>',
    '2026-09-20T17:30:00.000Z',
  ),
  insight(
    'm-i6',
    'm-gemeinsam',
    'Der Bruder, der Gottes Wort sagt',
    '<blockquote data-page=""><p>Darum braucht der Christ den Christen, der ihm Gottes Wort sagt.</p></blockquote><p>Gemeinde ist kein Zusatz zum Glauben. Gewissheit kommt von außen, durch das Wort, das mir ein anderer zuspricht.</p>',
    '2026-08-30T16:00:00.000Z',
  ),
  insight(
    'm-i7',
    'm-spurgeon',
    'Die Predigt vorbereiten',
    '<p>Spurgeon rät: das Herz des Predigers vor dem Manuskript bereiten. Erst selbst vom Text getroffen sein, dann predigen.</p><ul><li>Den Text oft lesen, laut.</li><li>Einfach reden; Bilder aus dem Alltag.</li><li>Christus in jedem Text suchen.</li></ul>',
    '2026-12-01T21:00:00.000Z',
  ),
];

const MAGNIFICAT_NOTIZEN =
  '<h2>Beobachtungen</h2><p>Maria singt, <b>bevor</b> sich äußerlich etwas geändert hat. Sie ist schwanger, unverheiratet, arm, und sie singt schon.</p><p>„Er hat angesehen die Niedrigkeit seiner Magd“: ταπείνωσις meint nicht Demut als Tugend, sondern den niedrigen Stand.</p><ul><li>V. 46–48: Gottes Blick auf Maria</li><li>V. 49–50: Er hat Großes getan, sein Name ist heilig</li><li>V. 51–53: Umkehrung der Verhältnisse</li><li>V. 54–55: Er gedenkt an Abraham</li></ul><h2>Bezüge</h2><p>Hannas Lied <span class="bib">1. Samuel 2,1–10</span>; <span class="bib">Psalm 113,7–8</span>: „der den Geringen aufrichtet aus dem Staube“.</p><h2>Erlebt</h2><p>Oma Hilde hat im Krankenhaus noch „Lobe den Herren“ gesungen, als sie kaum noch sprechen konnte.</p><blockquote><p>Gott sieht nicht auf das Ansehen, sondern auf das Herz.</p></blockquote><h2>Gesetz und Evangelium</h2><p>Gesetz: V. 51–52, die Hochmütigen zerstreut, die Gewaltigen gestürzt. Nicht moralisieren, es trifft auch mich.</p><p>Evangelium: Er hat angesehen. Er hilft auf. Nicht weil Maria etwas war, sondern weil er barmherzig ist (V. 50, 54).</p><h2>Fragen</h2><p>Wo erwarte ich Gottes Handeln nur „oben“? Wer ist bei uns niedrig und wird übersehen?</p>';

const MAGNIFICAT_PREDIGT =
  '<p>Liebe Gemeinde, kennt ihr das: Man singt, obwohl noch nichts gut ist? Man steht im Gottesdienst, das Herz ist schwer, und trotzdem singt man mit.</p><p>Maria singt, <b>bevor</b> sich äußerlich etwas geändert hat. Sie ist schwanger, unverheiratet, arm. Im Dorf wird geredet. Und doch beginnt sie: „Meine Seele erhebt den Herrn.“</p><h2>Er hat angesehen</h2><p class="leit">Gott sieht hinab, wo wir wegsehen.</p><p>Das Wort für Niedrigkeit meint nicht eine Tugend, sondern einen Stand. Maria lobt nicht ihre Demut, sie staunt über Gottes Blick. <span class="bib">Lukas 1,48</span></p><p>Wir schauen gern nach oben: auf die Starken, die Erfolgreichen, die Sichtbaren. Gott schaut zuerst nach unten. In einen Stall, an einen Rand, in ein unscheinbares Leben.</p><p class="kern">Gottes Blick macht groß, was klein ist.</p><h3>Für uns</h3><p>Vielleicht fühlst du dich heute übersehen. In der Familie, auf der Arbeit, sogar hier in der Gemeinde. Hör, was Maria singt: Er hat angesehen. Auch dich.</p><h2>Er hat Großes getan</h2><p>Dann wird das Lied laut: Die Gewaltigen stürzt er vom Thron, die Niedrigen erhebt er. Die Hungrigen füllt er, die Reichen lässt er leer ausgehen. <span class="bib">Lukas 1,52–53</span></p><p>Das ist zuerst kein Trostwort, sondern ein Wort, das erschrickt. Wer satt und sicher ist, wer meint, Gott nicht zu brauchen, der bleibt leer. Das gilt auch mir.</p><blockquote><p>Billige Gnade ist der Todfeind unserer Kirche.</p><p>— Dietrich Bonhoeffer, Nachfolge</p></blockquote><p>Aber Gott stürzt nicht, um zu vernichten. Er stürzt, damit wir mit leeren Händen kommen. Und leere Hände kann er füllen.</p><h2>Er hat gedacht</h2><p class="leit">Gott vergisst seine Verheißung nicht.</p><p>Am Ende singt Maria von Abraham. Hunderte Jahre lagen dazwischen. Und doch: „Er gedenkt der Barmherzigkeit.“ <span class="bib">Lukas 1,54–55</span></p><p>Das Kind in ihrem Leib ist die Antwort auf alle Verheißungen. In Jesus Christus kommt Gott selbst ganz nach unten, bis ans Kreuz, damit wir aufgerichtet werden.</p><h4>Zum Mitnehmen</h4><p>Du musst nicht groß sein, damit Gott dich sieht. Du darfst singen, bevor alles gut ist, weil er schon gehandelt hat.</p><p>Amen.</p>';

const ADVENT1_PREDIGT =
  '<p>Liebe Gemeinde, „Du, Tochter Zion, freue dich sehr!“ So beginnt der Prophet. Mitten in Not ruft er zur Freude auf.</p><h2>Dein König kommt</h2><p class="leit">Er kommt zu dir, nicht du zu ihm.</p><p>Nicht wir machen uns auf den Weg zu Gott. Er kommt. <span class="bib">Sacharja 9,9</span></p><h2>Er kommt anders</h2><p>Kein Schlachtross, sondern ein Esel. Kein Heer, sondern Frieden für die Völker.</p><p class="kern">Gerecht und ein Helfer: Er bringt mit, was uns fehlt.</p><h4>Für uns</h4><p>Macht hoch die Tür! Nicht, weil wir ihn hereinholen müssten, sondern weil er schon vor der Tür steht.</p><p>Amen.</p>';

const JESAJA_NOTIZEN =
  '<h2>Aufbau</h2><ul><li>V. 1–2: Tröstet mein Volk</li><li>V. 3–5: Bereitet dem Herrn den Weg</li><li>V. 6–8: Alles Fleisch ist Gras, aber das Wort bleibt</li><li>V. 9–11: Siehe, da ist euer Gott, wie ein Hirte</li></ul><p class="kern">Gottes Wort bleibt, wenn alles andere welkt.</p><h2>Fragen für das Gespräch</h2><p>Was tröstet wirklich? Wo erleben wir, dass etwas „welkt“?</p>';

const HEILIGABEND_NOTIZEN =
  '<h2>Für das Seniorenheim</h2><p>Kurz, warm, bekannte Lieder. Nicht mahnen, trösten (Walther).</p><p>Die Hirten: die Übersehenen der Nacht. Zu ihnen kommt der Engel zuerst.</p><blockquote><p>Fürchtet euch nicht! Siehe, ich verkündige euch große Freude.</p></blockquote><p>Frau Berger hat sich „Stille Nacht“ gewünscht.</p>';

const RÖMER_NOTIZEN =
  '<h2>Der Wendepunkt</h2><p>„Nun aber“ in V. 21: nach drei Kapiteln Anklage kommt das Evangelium.</p><ul><li>Ohne Gesetz offenbart: die Gerechtigkeit Gottes</li><li>Durch den Glauben an Jesus Christus</li><li>Ohne Verdienst, aus Gnade</li></ul><p>Luther übersetzt V. 28 mit „allein durch den Glauben“. Darüber sprechen.</p>';

const REIHE_NOTIZEN =
  '<h2>Aufbau des Briefes</h2><p>Ein Dankbrief aus der Gefangenschaft. Das Wort „Freude“ und „sich freuen“ kommt immer wieder.</p><ul><li>Kap. 1: Freude trotz Fesseln</li><li>Kap. 2: Gesinnung Christi</li><li>Kap. 3: Alles für Schaden achten</li><li>Kap. 4: Freut euch in dem Herrn allewege</li></ul><h2>Leitfrage der Reihe</h2><p class="kern">Freude im Herrn ist keine Stimmung, sondern eine Gewissheit.</p>';

const PHIL1_NOTIZEN =
  '<h2>Erste Gedanken</h2><p>Paulus beginnt mit Dank, nicht mit Klage. „Ich danke meinem Gott, sooft ich euer gedenke.“</p><p>V. 6: „der in euch angefangen hat das gute Werk, der wird’s auch vollenden“. Gottes Werk, nicht unseres.</p>';

const REIHE: Reihe = {
  id: 'm-reihe-phil',
  titel: 'Freude im Herrn',
  text: 'Philipperbrief',
  notizen: REIHE_NOTIZEN,
  createdAt: '2026-11-20T09:00:00.000Z',
  updatedAt: T,
};

const DIENSTE: Dienst[] = [
  dienst({
    id: 'm-advent1',
    art: 'predigt',
    date: '2026-11-29',
    text: 'Sacharja 9,9–10',
    titel: 'Dein König kommt zu dir',
    kern: 'Er kommt zu dir, gerecht und ein Helfer.',
    lieder: 'EG 1 Macht hoch die Tür\nEG 13 Tochter Zion\nEG 16 Die Nacht ist vorgedrungen',
    html: ADVENT1_PREDIGT,
    probe: { at: '2026-11-28T19:30:00.000Z', sek: 58 },
    gehalten: { at: '2026-11-29T09:20:00.000Z', sek: 64 },
  }),
  dienst({
    id: 'm-jesaja',
    art: 'bibelstunde',
    date: '2026-12-09',
    ort: 'Gemeindehaus',
    text: 'Jesaja 40,1–11',
    titel: 'Tröstet mein Volk',
    notizen: JESAJA_NOTIZEN,
    gehalten: { at: '2026-12-09T18:30:00.000Z', sek: 0 },
  }),
  dienst({
    id: 'm-magnificat',
    art: 'predigt',
    date: '2026-12-20',
    text: 'Lukas 1,46–55',
    titel: 'Meine Seele erhebt den Herrn',
    kern: 'Gottes Blick macht groß, was klein ist.',
    lieder: 'EG 11 Wie soll ich dich empfangen\nEG 13 Tochter Zion\nEG 16 Die Nacht ist vorgedrungen',
    absprache: 'Lesung: Schwester Ruth. Kollekte für die Diakonie. Nach der Predigt Chor.',
    notizen: MAGNIFICAT_NOTIZEN,
    html: MAGNIFICAT_PREDIGT,
    probe: { at: '2026-12-15T19:10:00.000Z', sek: 164 },
    proben: [
      { at: '2026-12-13T20:00:00.000Z', sek: 212 },
      { at: '2026-12-15T19:10:00.000Z', sek: 164 },
    ],
  }),
  dienst({
    id: 'm-heiligabend',
    art: 'andacht',
    date: '2026-12-24',
    time: '16:00',
    ort: 'Seniorenheim Abendrot',
    text: 'Lukas 2,8–14',
    titel: 'Fürchtet euch nicht',
    lieder: 'EG 44 O du fröhliche\nEG 46 Stille Nacht',
    notizen: HEILIGABEND_NOTIZEN,
  }),
  dienst({ id: 'm-silvester', art: 'predigt', date: '2026-12-31', time: '18:00', text: 'Psalm 90', titel: 'Lehre uns bedenken', lieder: 'EG 58 Nun lasst uns gehn und treten\nEG 65 Von guten Mächten' }),
  dienst({
    id: 'm-phil1',
    art: 'predigt',
    date: '2027-01-10',
    text: 'Philipper 1,1–11',
    titel: 'Dank aus dem Gefängnis',
    reiheId: REIHE.id,
    notizen: PHIL1_NOTIZEN,
  }),
  dienst({ id: 'm-roemer', art: 'bibelstunde', date: '2027-01-13', ort: 'Gemeindehaus', text: 'Römer 3,21–28', notizen: RÖMER_NOTIZEN }),
  dienst({ id: 'm-phil2', art: 'predigt', date: '2027-01-24', text: 'Philipper 1,12–26', reiheId: REIHE.id }),
  dienst({ id: 'm-phil3', art: 'predigt', date: '', text: 'Philipper 2,5–11', titel: 'Die Gesinnung Christi', reiheId: REIHE.id }),
  dienst({ id: 'm-phil4', art: 'predigt', date: '', text: 'Philipper 4,4–7', titel: 'Freut euch in dem Herrn', reiheId: REIHE.id }),
];

const NOTIZBUCH =
  '<h3>2. Dezember 2026</h3><p>Advent heißt nicht, dass wir warten, bis Gott kommt, sondern dass er schon unterwegs ist.</p><h3>11. Dezember 2026</h3><p>Beim Spaziergang: Die Krippe war ein Futtertrog. Gott legt sich dahin, wo gegessen wird. Abendmahl?</p><h3>14. Dezember 2026</h3><p>Nachts: Gnade ist kein Lohn, sondern ein Blick.</p><blockquote><p>Herr, lehre uns bedenken, dass wir sterben müssen, auf dass wir klug werden.</p></blockquote><p>Für Silvester aufheben.</p>';

export function musterBackup(): Backup {
  return {
    format: BACKUP_FORMAT,
    version: 1,
    exportedAt: T,
    books: BOOKS,
    insights: INSIGHTS,
    dienste: DIENSTE,
    reihen: [REIHE],
    notizbuch: [{ id: 'frei', notizen: NOTIZBUCH, updatedAt: T }],
  };
}

/** Einmal je Gerät: die Musterdaten einspielen und den Prediger einschalten. */
export async function ladeMuster(): Promise<void> {
  try {
    if (localStorage.getItem(FLAG) === '1') return;
    await importBackup(musterBackup());
    localStorage.setItem(FLAG, '1');
    setPrediger(true);
  } catch {
    // Kein Speicher: dann eben ohne Muster.
  }
}
