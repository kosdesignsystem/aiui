import { Icon, type IconName } from '../src/ui/Icon';
import './files.scss';

export const filesTimeline = [
  { at: 0, selected: 0, panel: null },
  { at: 480, selected: 1, panel: null, touch: 'pdf' },
  { at: 1100, selected: 2, panel: null, touch: 'html' },
  { at: 1660, selected: 3, panel: null, touch: 'document' },
  { at: 2490, selected: 3, panel: 'root', touch: 'move' },
  { at: 3590, selected: 3, panel: 'downloads', touch: 'downloads' },
  { at: 4630, selected: 3, panel: 'moving', touch: 'submit' },
  { at: 7240, selected: 3, panel: 'complete' },
] as const;

export type FilesTouch = Extract<(typeof filesTimeline)[number], { touch: string }>['touch'];
export const filesTouchLead = 140;

const folders = ['Загрузки', 'Документы', 'Удаленные'] as const;
const recentFiles = [
  { id: 'pdf', title: 'Снимок экрана 2025-03-03 в 14.', format: 'PDF', size: '906 КБ' },
  { id: 'html', title: '1.html', format: 'HTML', size: '23 КБ' },
  { id: 'document', title: 'Заявка на патент_Дизайн_', suffix: '...docx', format: 'W', size: '1 МБ' },
  { id: 'copy', title: 'Заявка на патент_Дизайн_', suffix: '...docx', format: 'W', size: '1 МБ' },
  { id: 'jpg', title: '1 (17 files merged).jpg', format: 'JPG', size: '' },
] as const;

type FileFormat = (typeof recentFiles)[number]['format'];

function FileBadge({ format, moving = false }: { format: FileFormat; moving?: boolean }) {
  return <span className={`files-format${moving ? ' files-format--moving' : ''}`} data-format={format} aria-hidden="true">
    {format === 'HTML' ? <Icon name="language" width={22} height={22} aria-hidden/> : format}
  </span>;
}

function FilesIconButton({ icon, label, className = '', size = 20 }: {
  icon: IconName;
  label: string;
  className?: string;
  size?: number;
}) {
  return <button type="button" className={`files-icon-button ${className}`.trim()} aria-label={label}>
    <Icon name={icon} width={size} height={size} aria-hidden/>
  </button>;
}

function Touch() {
  return <i className="touch-indicator files-touch" aria-hidden="true"/>;
}

function FolderRow({ name, showMenu = false, touched = false }: { name: string; showMenu?: boolean; touched?: boolean }) {
  const appearance = name === 'Документы' ? 'empty' : name === 'Удаленные' ? 'trash' : 'filled';
  return <li className="files-row">
    <span className="files-folder" data-appearance={appearance} aria-hidden="true"/>
    <span className="files-row__text">{name}</span>
    {showMenu && <FilesIconButton icon="more-horizontal" label={`Действия папки «${name}»`} size={18}/>}
    {touched && <Touch/>}
  </li>;
}

function FilesStatus() {
  return <div className="files-status" aria-hidden="true">
    <i className="files-status__camera"/>
    <time>13:52</time>
    <span className="files-status__indicators">
      <i className="files-status__signal"><i/><i/><i/><i/></i>
      <Icon name="wifi" width={14} height={14} aria-hidden/>
      <i className="files-status__battery"/>
      <span>8%</span>
    </span>
  </div>;
}

function FilesNavigation({ processing }: { processing: boolean }) {
  return <div className="files-navigation" data-processing={processing} aria-hidden="true">
    <Icon name="mobile-back-outline" width={24} height={24} aria-hidden/>
    <Icon name="mobile-home-outline" width={24} height={24} aria-hidden/>
    <i/>
  </div>;
}

function FilesList({ selected, touch }: { selected: number; touch?: FilesTouch }) {
  return <>
    <header className="files-header">
      {selected === 0 ? <h2>Файлы</h2> : <div className="files-selection">
        <span>Выбрано: {selected}</span>
        <FilesIconButton icon="done-all" label="Выбрать всё"/>
        <FilesIconButton icon="close" label="Снять выделение"/>
      </div>}
    </header>
    <div className="files-list">
      <h3>Папки</h3>
      <ul>{folders.map(name => <FolderRow key={name} name={name} showMenu={selected === 0}/>)}</ul>
      <h3>Сегодня</h3>
      <ul>{recentFiles.map((file, index) => <li key={file.id} className="files-row" data-selected={index < selected}>
        <FileBadge format={file.format}/>
        <div className="files-row__text">
          <div className="files-row__name"><span>{file.title}</span>{'suffix' in file && <span>{file.suffix}</span>}</div>
          {file.size && <small>{file.size}</small>}
        </div>
        {(selected === 0 || (selected === 1 && index === 0)) &&
          <FilesIconButton icon="more-horizontal" label={`Действия файла «${file.title}»`} size={18}/>}
        {touch === file.id && <Touch/>}
      </li>)}</ul>
    </div>
    {selected === 0 ? <div className="files-actions files-actions--browse">
      <FilesIconButton icon="more-horizontal" label="Действия"/>
      <label className="files-search">
        <Icon name="search" width={20} height={20} aria-hidden/>
        <input aria-label="Поиск" placeholder="Поиск"/>
      </label>
    </div> : <div className="files-actions">
      <button type="button">Переместить{touch === 'move' && <Touch/>}</button>
      <button type="button">Удалить</button>
    </div>}
  </>;
}

function DestinationSheet({ inDownloads, touch }: { inDownloads: boolean; touch?: FilesTouch }) {
  const destination = inDownloads ? folders[0] : 'Файлы';
  return <>
    <header className="files-sheet__header">
      <FilesIconButton icon={inDownloads ? 'chevron-left' : 'folder-send-outline'}
        label={inDownloads ? 'Назад' : 'Место назначения'} size={18}/>
      <div><h3>{destination}</h3><p>Переместить 3 файла</p></div>
    </header>
    <div className="files-sheet__destinations">
      <div className="files-sheet__add">
        <FilesIconButton icon="add" label="Добавить папку"/>
        <span>Добавить папку</span>
      </div>
      <ul>{(inDownloads ? ['Telegram'] : folders.slice(0, 2)).map(name =>
        <FolderRow key={name} name={name} touched={name === folders[0] && touch === 'downloads'}/>)}</ul>
    </div>
    {inDownloads && <div className="files-breadcrumb">
      <Icon name="home-outline" width={17} height={17} aria-hidden/><i aria-hidden="true">/</i><span>{destination}</span>
    </div>}
    <button type="button" className="files-sheet__submit">
      Переместить в {destination}{touch === 'submit' && <Touch/>}
    </button>
  </>;
}

function TransferSheet({ complete, selected }: { complete: boolean; selected: number }) {
  return <>
    <div className="files-transfer">
      {complete ? <div className="files-transfer__done" role="status" aria-label="Файлы перемещены">
        <Icon name="done" width={36} height={36} aria-hidden/>
      </div> : <>
        <div className="files-transfer__folder" aria-hidden="true"><i/></div>
        <div className="files-transfer__drop-zone" aria-hidden="true">
          {recentFiles.slice(0, selected).map(file => <FileBadge key={file.id} format={file.format} moving/>)}
        </div>
      </>}
    </div>
    <button type="button" className="files-sheet__submit" disabled>
      {complete ? 'Файлы перемещены' : 'Обработка файлов...'}
    </button>
  </>;
}

export function FilesScreen({ step, touch }: { step: number; touch?: FilesTouch }) {
  const { selected, panel } = filesTimeline[step];
  const processing = panel === 'moving' || panel === 'complete';

  return <div className="surface files-screen" data-panel={panel ?? undefined}>
    <FilesStatus/>
    <FilesList selected={selected} touch={panel ? undefined : touch}/>
    {panel && <>
      <div className="files-scrim" aria-hidden="true"/>
      <section className="files-sheet" role="dialog" aria-label="Перемещение файлов">
        {processing
          ? <TransferSheet complete={panel === 'complete'} selected={selected}/>
          : <DestinationSheet inDownloads={panel === 'downloads'} touch={touch}/>}
      </section>
    </>}
    <FilesNavigation processing={processing}/>
  </div>;
}
