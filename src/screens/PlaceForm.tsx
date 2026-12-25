import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { CUISINES } from '../lib/cuisines';
import { dayKey } from '../lib/dates';
import { cityOf, cuisineOf, HAS_GOOGLE, priceOf, snapOf, type GDetails, type GPhoto } from '../lib/google';
import { useStore } from '../lib/store';
import type { GSnap, Place, Price } from '../lib/types';
import { BigTabs, Btn, Chip, Field, Input, Page, T } from '../ui/kit';
import { FoodPhoto } from '../ui/PhotoPicker';
import { PlaceSearch } from '../ui/PlaceSearch';
import { StarInput } from '../ui/Stars';
import { PAD, S } from '../ui/theme';
import { WhenPicker } from '../ui/WhenPicker';

type Props = {
  open: boolean;
  onClose: () => void;
  /** Edit this place; otherwise add a new one. */
  place?: Place | null;
  status?: Place['status'];
  /** Called with the new place's id after adding. */
  onAdded?: (id: string, status: Place['status']) => void;
};

/** Add a place (been or to try) or edit one. Search Google to fill it in, or type it by hand. */
export default function PlaceForm({ open, onClose, place, status = 'been', onAdded }: Props) {
  return (
    <Page open={open} onClose={onClose} title={place ? 'Edit place' : 'New place'} fade>
      {open ? <Form key={place?.id ?? `new-${status}`} place={place} status={status} onClose={onClose} onAdded={onAdded} /> : null}
    </Page>
  );
}

function Form({ place, status: start, onClose, onAdded }: Omit<Props, 'open'> & { status: Place['status'] }) {
  const { state, addPlace, updatePlace, cloud } = useStore();
  // Google search runs through our server, which only answers signed-in people (keeps the Google bill safe).
  const google = HAS_GOOGLE && !!cloud.session;
  const editing = !!place;
  const [name, setName] = useState(place?.name ?? '');
  const [cuisine, setCuisine] = useState(place?.cuisine ?? '');
  const [area, setArea] = useState(place?.area ?? state.taste?.city ?? '');
  const [price, setPrice] = useState<Price | null>(place?.price ?? null);
  const [photo, setPhoto] = useState<string | null>(place?.photo ?? null);
  const [status, setStatus] = useState<Place['status']>(place?.status ?? start);
  const [rating, setRating] = useState<number | null>(place?.rating ?? null);
  const [notes, setNotes] = useState(place?.notes ?? '');
  const [when, setWhen] = useState<string | null>(dayKey(new Date()));
  const [gid, setGid] = useState<string | null>(place?.gid ?? null);
  const [gPhoto, setGPhoto] = useState<GPhoto | null>(null);
  const [g, setG] = useState<GSnap | null>(place?.g ?? null);
  const [coverPhoto, setCoverPhoto] = useState<string | null>(place?.g?.cover ? place.photo ?? null : null);
  const shownPhoto = gPhoto;

  const fill = (d: GDetails) => {
    const p = d.place;
    setGid(p.id);
    if (p.displayName?.text) setName(p.displayName.text);
    setCuisine(cuisineOf(p) ?? cuisine);
    setArea(cityOf(p) ?? area);
    setPrice(priceOf(p) ?? price);
    const cover = !!d.inline && !photo;
    if (cover) {
      setPhoto(d.inline!);
      setCoverPhoto(d.inline!);
    }
    else setGPhoto(d.photos[0] ?? null);
    setG({ ...snapOf(p), photos: d.photos.map((x) => x.uri), logo: d.logo ?? null, cover });
  };
  const unpick = () => {
    setGid(null);
    setG(null);
    setGPhoto(null);
  };

  const areas = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of Object.values(state.places)) if (p.area) m.set(p.area, (m.get(p.area) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([a]) => a).slice(0, 6);
  }, [state.places]);
  const cuisineChips = useMemo(() => {
    const used = Object.values(state.places).map((p) => p.cuisine).filter((c): c is string => !!c);
    return [...new Set([...used, ...CUISINES])].slice(0, 20);
  }, [state.places]);

  const ok = name.trim().length > 0;
  const save = () => {
    if (!ok) return;
    const data = { gid, g: g ? { ...g, cover: !!g.cover && !!photo && photo === coverPhoto } : null, name: name.trim(), cuisine: cuisine.trim() || undefined, area: area.trim() || undefined, price, photo, status, rating: status === 'been' ? rating : place?.rating ?? null, notes: notes.trim() || undefined };
    if (place) {
      updatePlace(place.id, data);
      onClose();
    } else {
      const id = addPlace(data, status === 'been' ? when : undefined);
      onClose();
      onAdded?.(id, status);
    }
  };

  return (
    <>
      {editing ? null : (
        <BigTabs
          value={status}
          onChange={setStatus}
          options={[
            { id: 'been', label: 'I’ve been' },
            { id: 'want', label: 'Want to try' },
          ]}
        />
      )}

      <Field label="Name">
        {google ? (
          <PlaceSearch value={name} onChangeText={setName} picked={!!gid} onPick={fill} onUnpick={unpick} />
        ) : (
          <>
            <Input value={name} onChangeText={setName} placeholder="Restaurant, café, food truck…" autoCapitalize="words" big returnKeyType="done" />
            {HAS_GOOGLE ? <T v="small" style={{ marginTop: S(1) }}>Sign in on the You tab to search places and fill in the details for you.</T> : null}
          </>
        )}
      </Field>

      <FoodPhoto photo={photo} onChange={setPhoto} height={190} fallback={gid && shownPhoto ? { uri: shownPhoto.uri, caption: shownPhoto.by ? `Google photo by ${shownPhoto.by} · tap to add yours` : 'Photo from Google · tap to add yours' } : null} />

      <Field label="Cuisine">
        <Input value={cuisine} onChangeText={setCuisine} placeholder="Type or pick one" autoCapitalize="words" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -PAD }} contentContainerStyle={{ gap: S(2), paddingHorizontal: PAD }} keyboardShouldPersistTaps="handled">
          {cuisineChips.map((c) => (
            <Chip key={c} label={c} on={cuisine === c} onPress={() => setCuisine(cuisine === c ? '' : c)} />
          ))}
        </ScrollView>
      </Field>

      <Field label="Area or city">
        <Input value={area} onChangeText={setArea} placeholder="e.g. Fremont" autoCapitalize="words" />
        {areas.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S(2) }}>
            {areas.map((a) => (
              <Chip key={a} label={a} on={area === a} onPress={() => setArea(area === a ? '' : a)} />
            ))}
          </View>
        ) : null}
      </Field>

      <Field label="Price">
        <View style={{ flexDirection: 'row', gap: S(2) }}>
          {([1, 2, 3, 4] as Price[]).map((p) => (
            <Chip key={p} label={'$'.repeat(p)} on={price === p} onPress={() => setPrice(price === p ? null : p)} />
          ))}
        </View>
      </Field>

      {status === 'been' ? (
        <>
          <Field label="Your rating">
            <StarInput value={rating} onChange={setRating} />
          </Field>
          {editing ? null : (
            <Field label="When did you go?">
              <WhenPicker onChange={setWhen} />
            </Field>
          )}
        </>
      ) : null}

      <Field label={status === 'want' ? 'Why it’s on the list' : 'Notes'}>
        <Input value={notes} onChangeText={setNotes} placeholder={status === 'want' ? 'Who recommended it, what to order…' : 'Parking, best time to go, who you went with…'} multiline />
      </Field>

      <Btn label={editing ? 'Save changes' : status === 'want' ? 'Add to my list' : 'Add place'} icon="checkmark" onPress={save} disabled={!ok} />
    </>
  );
}
