'use client';

import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type Modifier,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';

import { roundColor } from '@/lib/colors';
import { vars } from '@/lib/css';
import type { Round } from '@/lib/types';

/* 왼쪽 라운드 목록 — 끌어서 순서를 바꿉니다.
   마우스는 줄 어디를 잡아도 되고(조금 움직여야 시작하니 그냥 누르면 고르기),
   손가락은 꾹 누르고 있다가 끌고(그냥 밀면 목록이 스크롤),
   키보드는 줄 오른쪽 손잡이에서 스페이스로 집어 화살표로 옮깁니다. */

interface Props {
  rounds: Round[];
  /** 지금 고른 라운드 — 표지나 꾸미기를 보고 있으면 -1 */
  sel: number;
  onSelect: (i: number) => void;
  onMove: (from: number, to: number) => void;
}

/** 옆으로는 안 움직이고 위아래로만 */
const upDownOnly: Modifier = ({ transform }) => ({ ...transform, x: 0 });

export function RoundList({ rounds, sel, onSelect, onMove }: Props) {
  // 끌 때 쓰는 이름표. 라운드 이름표가 없거나 겹치면 자리 번호로 대신합니다
  const ids = rounds.map((r, i) => (r.id && rounds.findIndex((x) => x.id === r.id) === i ? r.id : `#${i}`));
  const at = (id: UniqueIdentifier) => ids.indexOf(String(id));
  const name = (id: UniqueIdentifier) => `'${rounds[at(id)]?.t || '라운드'}'`;

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // 화면 낭독기에 읽어 줄 말 (기본은 영어라 한국어로 바꿉니다)
  const announcements: Announcements = {
    onDragStart: ({ active }) => `${name(active.id)} 라운드를 집었습니다. 지금 ${at(active.id) + 1}번째입니다.`,
    onDragOver: ({ active, over }) =>
      over ? `${name(active.id)} 라운드를 ${at(over.id) + 1}번째 자리로 옮기는 중입니다.` : `${name(active.id)} 라운드가 목록 밖에 있습니다.`,
    onDragEnd: ({ active, over }) =>
      over ? `${name(active.id)} 라운드를 ${at(over.id) + 1}번째에 놓았습니다.` : `${name(active.id)} 라운드를 제자리에 두었습니다.`,
    onDragCancel: ({ active }) => `${name(active.id)} 라운드 옮기기를 그만두었습니다.`,
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = at(active.id);
    const to = at(over.id);
    if (from >= 0 && to >= 0) onMove(from, to);
  };

  return (
    <DndContext
      id="round-list"
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[upDownOnly]}
      onDragEnd={onDragEnd}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            '스페이스바를 누르면 라운드를 집습니다. 위아래 화살표로 자리를 옮기고, 스페이스바를 다시 누르면 내려놓습니다. Esc 를 누르면 그만둡니다.',
        },
      }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <div className="rlist sortable">
          {rounds.map((r, i) => (
            <Row key={ids[i]} id={ids[i]} r={r} i={i} on={sel === i} onSelect={() => onSelect(i)} />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}

function Row({ id, r, i, on, onSelect }: { id: string; r: Round; i: number; on: boolean; onSelect: () => void }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id,
    attributes: { roleDescription: '순서 바꾸기 손잡이' },
  });
  const n = (r.q || []).length;
  // 키보드로 집는 것만 손잡이에 두고, 마우스 · 손가락으로 잡는 것은 줄 전체에 둡니다
  const { onKeyDown, ...grab } = listeners ?? {};
  const keyGrab = onKeyDown as React.KeyboardEventHandler<HTMLButtonElement> | undefined;

  return (
    <div
      ref={setNodeRef}
      className={'rrow' + (isDragging ? ' dragging' : '')}
      style={{ ...vars({ '--dot': roundColor(r.c) }), transform: CSS.Translate.toString(transform), transition }}
      {...grab}
    >
      <button className={'ritem' + (on ? ' on' : '')} type="button" onClick={onSelect} aria-current={on ? 'true' : undefined}>
        <i aria-hidden="true">{i + 1}</i>
        <b>{r.t}</b>
        {n ? <em>{n}</em> : <em className="solo">한 장</em>}
      </button>
      <button
        ref={setActivatorNodeRef}
        type="button"
        className="grip"
        {...attributes}
        onKeyDown={keyGrab}
        aria-label={`${r.t} 라운드 순서 바꾸기`}
        title="끌어서 순서 바꾸기"
      >
        <GripVertical size={16} strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  );
}
