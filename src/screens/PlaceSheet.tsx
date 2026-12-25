import { useState } from 'react';
import { Linking, NativeScrollEvent, NativeSyntheticEvent, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { dayKey, niceDay } from '../lib/dates';
import { details, HAS_GOOGLE, snapOf, todayHours } from '../lib/google';
import { dishesOf, lastVisit, priceLabel, visitsOf } from '../lib/stats';
import { useStore } from '../lib/store';
import type { Dish, Place } from '../lib/types';
import { Carousel } from '../ui/Carousel';
import { Food, FoodThumb, cuisineIcon } from '../ui/Food';
import { Btn, Chip, Confirm, Field, Icon, IconBtn, InfoRow, Input, Page, Sheet, T, Tag } from '../ui/kit';
import { FoodPhoto } from '../ui/PhotoPicker';
import { Stars, StarInput } from '../ui/Stars';
import { C, F, PAD, R, S } from '../ui/theme';
import { shortWhen, WhenPicker } from '../ui/WhenPicker';

function openUrl(url: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.open(url, '_blank', 'noopener');
  else Linking.openURL(url).catch(() => {});
}

/** Opens the place in Google Maps when it came from Google search, otherwise a maps search by name and area. */
export function openDirections(p: Place) {
  const q = encodeURIComponent([p.name, p.area].filter(Boolean).join(' '));
  if (p.gid && !p.gid.startsWith('mock')) return openUrl(`https://www.google.com/maps/search/?api=1&query=${q}&query_place_id=${encodeURIComponent(p.gid)}`);
  openUrl(Platform.OS === 'ios' ? `https://maps.apple.com/?q=${q}` : `https://www.google.com/maps/search/?api=1&query=${q}`);
}

type Sub = null | { kind: 'visit' } | { kind: 'dish'; dish: Dish | null };

/** Place details, laid out like the reference's product page: sticker gallery, name, tags, notes, info rows, and a bottom bar. */
export default function PlaceSheet({ id, start, onClose, onEdit }: { id: string | null; start?: 'visit'; onClose: () => void; onEdit: (p: Place) => void }) {
  const { state } = useStore();
  const place = id ? state.places[id] : null;
  const [shown, setShown] = useState<string | null>(null);
  const [sub, setSub] = useState<Sub>(null);
  // Opening a place (or the same place from its card's quick button) resets the sub-page during render.
  const key = place ? `${place.id}:${start ?? ''}` : null;
  if (key !== shown) {
    setShown(key);
    setSub(start === 'visit' ? { kind: 'visit' } : null);
  }
  return (
    <>
      <Page open={!!place} onClose={onClose} title={place?.status === 'want' ? 'To try' : 'Place details'} fade right={place ? <More place={place} onEdit={onEdit} onClose={onClose} /> : null} footer={place ? <Footer place={place} onVisit={() => setSub({ kind: 'visit' })} /> : null}>
        {place ? <Body place={place} onDish={(dish) => setSub({ kind: 'dish', dish })} /> : null}
        {place ? (
          <>
            <VisitPage place={place} open={sub?.kind === 'visit'} onClose={() => setSub(null)} />
            <DishPage place={place} dish={sub?.kind === 'dish' ? sub.dish : null} open={sub?.kind === 'dish'} onClose={() => setSub(null)} />
          </>
        ) : null}
      </Page>
    </>
  );
}

function More({ place: p, onEdit, onClose }: { place: Place; onEdit: (p: Place) => void; onClose: () => void }) {
  const { removePlace } = useStore();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <IconBtn icon="ellipsis-horizontal" label="More" size={48} onPress={() => setOpen(true)} style={{ backgroundColor: 'rgba(246,230,203,0.7)' }} />
      <Sheet open={open} onClose={() => setOpen(false)}>
        <View style={{ gap: S(2), paddingBottom: S(2) }}>
          <T v="h2" style={{ marginBottom: S(2) }}>{p.name}</T>
          <Btn label="Edit details" icon="create-outline" kind="ghost" onPress={() => { setOpen(false); onEdit(p); }} />
          <Btn label="Directions" icon="navigate-outline" kind="ghost" onPress={() => { setOpen(false); openDirections(p); }} />
          <Btn label={p.status === 'been' ? 'Delete place' : 'Remove from list'} icon="trash-outline" kind="danger" onPress={() => { setOpen(false); setConfirm(true); }} />
        </View>
      </Sheet>
      <Confirm
        open={confirm}
        title={`Delete ${p.name}?`}
        body={p.status === 'been' ? 'Its rating, visits and dishes will be deleted too.' : 'It comes off your to-try list.'}
        yes="Delete"
        danger
        onYes={() => { onClose(); removePlace(p.id); }}
        onClose={() => setConfirm(false)}
      />
    </>
  );
}

function Footer({ place: p, onVisit }: { place: Place; onVisit: () => void }) {
  const been = p.status === 'been';
  return (
    <>
      <View style={{ flex: 1 }}>
        {been ? (
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4 }}>
            <T style={st.big}>{p.rating ? p.rating.toFixed(1) : '–'}</T>
            <T v="label" style={{ marginBottom: 9 }}>/ 5</T>
          </View>
        ) : (
          <T style={[st.big, { fontSize: 32 }]}>{priceLabel(p.price) ?? 'To try'}</T>
        )}
      </View>
      <Btn label={been ? 'Log a visit' : 'I’ve been here'} icon={been ? 'add' : 'checkmark'} onPress={onVisit} style={{ paddingHorizontal: S(7) }} />
    </>
  );
}

function Body({ place: p, onDish }: { place: Place; onDish: (d: Dish | null) => void }) {
  const { state, updatePlace, removeVisit, cloud } = useStore();
  const { width } = useWindowDimensions();
  const w = Math.min(width, 520) - PAD * 2;
  const visits = visitsOf(state.visits, p.id);
  const dishes = dishesOf(state.dishes, p.id);
  const been = p.status === 'been';
  const [slide, setSlide] = useState(0);
  const gs = p.g;
  const photos = [gs?.photos?.length && gs.cover ? null : p.photo, ...dishes.map((d) => d.photo)].filter((x, i, a): x is string => !!x && a.indexOf(x) === i);
  const gallery = gs?.photos?.length ? [...gs.photos, ...photos] : null;
  const [allHours, setAllHours] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const hours = todayHours(gs?.hours);
  // Only on tap: re-reads Google's rating and hours (and a photo if the place has none).
  const refresh = () => {
    if (!p.gid || refreshing) return;
    setRefreshing(true);
    details(p.gid, undefined, 10, !p.photo, !gs?.logo)
      .then((d) => {
        const cover = d.inline && !p.photo ? d.inline : null;
        updatePlace(p.id, { g: { ...snapOf(d.place), photos: d.photos.map((x) => x.uri), logo: d.logo ?? gs?.logo ?? null, cover: cover ? true : !!gs?.cover }, ...(cover ? { photo: cover } : {}) });
      })
      .catch(() => {})
      .finally(() => setRefreshing(false));
  };
  const [allVisits, setAllVisits] = useState(false);
  const last = lastVisit(state.visits, p.id);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => setSlide(Math.round(e.nativeEvent.contentOffset.x / w));

  return (
    <>
      {gallery ? (
        <Carousel photos={gallery} width={w} logo={gs?.logo} name={p.name} />
      ) : (
      <View style={{ height: w * 0.86, marginTop: -S(2) }}>
          {photos.length > 1 ? (
            <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={32}>
              {photos.map((ph, i) => (
                <View key={i} style={{ width: w, alignItems: 'center', justifyContent: 'center' }}>
                  <Food photo={ph} size={w * 0.86} tilt={i % 2 ? 3 : -3} />
                </View>
              ))}
            </ScrollView>
          ) : (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Food photo={photos[0]} size={w * 0.8} icon={cuisineIcon(p.cuisine)} />
            </View>
          )}
          {photos.length > 1 ? (
            <View style={st.pager}>
              <T style={{ fontFamily: F.bodyMed, fontSize: 13 }}>{slide + 1}</T>
              <T style={{ fontSize: 13, color: C.muted }}> / {photos.length}</T>
            </View>
          ) : null}
        </View>
      )}

      <View style={{ gap: S(3) }}>
        <T v="h1">{p.name}</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S(1.5) }}>
          {p.cuisine ? <Tag label={p.cuisine} i={0} /> : null}
          {p.area ? <Tag label={p.area} i={1} /> : null}
          {p.price ? <Tag label={priceLabel(p.price)!} i={2} /> : null}
          {been ? null : <Tag label="On your list" i={3} />}
        </View>
        {p.notes ? <T v="label" style={{ fontSize: 16, lineHeight: 24 }}>{p.notes}</T> : null}
      </View>

      <View style={{ gap: S(2.5) }}>
        {been ? (
          <InfoRow label="Your rating" value={<StarInput value={p.rating ?? null} onChange={(r) => updatePlace(p.id, { rating: r })} size={24} />} />
        ) : null}
        {been ? <InfoRow label="Visits" value={String(visits.length)} onPress={visits.length ? () => setAllVisits((x) => !x) : undefined} icon={visits.length ? (allVisits ? 'chevron-up' : 'chevron-down') : undefined} /> : null}
        {allVisits
          ? visits.map((v) => (
              <View key={v.id} style={st.visit}>
                <T style={{ flex: 1, fontSize: 15 }}>{niceDay(v.date)}</T>
                <Pressable onPress={() => removeVisit(v.id)} hitSlop={10} accessibilityLabel={`Remove visit on ${niceDay(v.date)}`}>
                  <Icon name="trash-outline" size={17} color={C.muted} />
                </Pressable>
              </View>
            ))
          : null}
        {been && last ? <InfoRow label="Last visit" value={niceDay(last)} /> : null}
        {gs?.rating ? <InfoRow label="Google rating" value={`${gs.rating.toFixed(1)} ★  (${(gs.count ?? 0).toLocaleString()})`} /> : null}
        {hours ? <InfoRow label="Hours today" value={hours} onPress={() => setAllHours((x) => !x)} icon={allHours ? 'chevron-up' : 'chevron-down'} /> : null}
        {allHours
          ? gs?.hours?.map((d) => {
              const [day, ...rest] = d.split(': ');
              return (
                <View key={d} style={st.visit}>
                  <T style={{ flex: 1, fontSize: 15 }}>{day}</T>
                  <T v="label" style={{ fontSize: 15 }}>{rest.join(': ')}</T>
                </View>
              );
            })
          : null}
        {gs?.phone ? <InfoRow label="Call" value={gs.phone} icon="call-outline" onPress={() => openUrl(`tel:${gs.phone!.replace(/[^\d+]/g, '')}`)} /> : null}
        {gs?.website ? <InfoRow label="Website" value={gs.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/.*$/, '')} icon="open-outline" onPress={() => openUrl(gs.website!)} /> : null}
        <InfoRow label="Directions" value={gs?.address ?? ''} icon="navigate-outline" onPress={() => openDirections(p)} />
        {p.gid && HAS_GOOGLE && cloud.session ? <InfoRow label={refreshing ? 'Updating…' : 'Update from Google'} value={gs ? `Saved ${new Date(gs.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}` : ''} icon="refresh" onPress={refresh} /> : null}
      </View>

      {been ? (
        <View style={{ gap: S(3) }}>
          <View style={st.head}>
            <T v="h2">Dishes</T>
            <Pressable onPress={() => onDish(null)} style={st.addSmall} accessibilityRole="button" accessibilityLabel="Add a dish">
              <Icon name="add" size={17} color={C.inkText} />
              <T style={{ fontFamily: F.bodyMed, fontSize: 14, color: C.inkText }}>Add dish</T>
            </Pressable>
          </View>
          {dishes.length === 0 ? (
            <Pressable onPress={() => onDish(null)} style={st.emptyDish}>
              <Icon name="restaurant-outline" size={22} color={C.muted} />
              <T v="label" style={{ flex: 1 }}>What did you order? Rate each dish so you know what to get next time.</T>
            </Pressable>
          ) : (
            dishes.map((d) => (
              <Pressable key={d.id} onPress={() => onDish(d)} style={({ pressed }) => [st.dish, pressed && { opacity: 0.75 }]} accessibilityLabel={`${d.name}, ${d.rating ?? 'no'} stars`}>
                <FoodThumb photo={d.photo} size={60} icon={cuisineIcon(p.cuisine)} />
                <View style={{ flex: 1, gap: 4 }}>
                  <T style={{ fontFamily: F.bodyMed, fontSize: 16 }} numberOfLines={1}>{d.name}</T>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: S(2) }}>
                    {d.rating ? <Stars value={d.rating} size={13} /> : <T v="small">Not rated</T>}
                    {d.again ? <Tag label="Order again" i={3} /> : null}
                  </View>
                </View>
                <Icon name="chevron-forward" size={16} color={C.faint} />
              </Pressable>
            ))
          )}
        </View>
      ) : null}
    </>
  );
}

function VisitPage({ place: p, open, onClose }: { place: Place; open: boolean; onClose: () => void }) {
  const { logVisit } = useStore();
  const [when, setWhen] = useState<string | null>(dayKey(new Date()));
  const been = p.status === 'been';
  return (
    <Page
      open={open}
      onClose={onClose}
      title={been ? 'Log a visit' : 'You went!'}
      footer={<Btn label={`Save · ${shortWhen(when)}`} icon="checkmark" onPress={() => { logVisit(p.id, when); onClose(); }} style={{ flex: 1 }} />}>
      {open ? (
        <>
          <View style={{ gap: S(1) }}>
            <T v="h1">{p.name}</T>
            <T v="label">{been ? 'When did you eat here?' : 'Nice. When did you go? It moves to your places.'}</T>
          </View>
          <WhenPicker onChange={setWhen} />
        </>
      ) : null}
    </Page>
  );
}

function DishPage({ place, dish, open, onClose }: { place: Place; dish: Dish | null; open: boolean; onClose: () => void }) {
  return (
    <Page open={open} onClose={onClose} title={dish ? 'Edit dish' : 'Add a dish'} fade>
      {open ? <DishForm key={dish?.id ?? 'new'} place={place} dish={dish} onDone={onClose} /> : null}
    </Page>
  );
}

/** Add or edit one dish: name, stars, order again, a note and a photo. */
function DishForm({ place, dish, onDone }: { place: Place; dish: Dish | null; onDone: () => void }) {
  const { saveDish, removeDish } = useStore();
  const [name, setName] = useState(dish?.name ?? '');
  const [rating, setRating] = useState<number | null>(dish?.rating ?? null);
  const [again, setAgain] = useState<boolean | null>(dish?.again ?? null);
  const [note, setNote] = useState(dish?.note ?? '');
  const [photo, setPhoto] = useState<string | null>(dish?.photo ?? null);
  const [confirm, setConfirm] = useState(false);
  const ok = name.trim().length > 0;
  const save = () => {
    if (!ok) return;
    saveDish({ id: dish?.id, placeId: place.id, name, rating, again: again ?? undefined, note: note.trim() || undefined, photo });
    onDone();
  };
  return (
    <>
      <FoodPhoto photo={photo} onChange={setPhoto} height={220} />
      <T v="label" style={{ marginTop: -S(2) }}>at {place.name}</T>
      <Field label="Dish">
        <Input value={name} onChangeText={setName} placeholder="e.g. Chicken biryani" autoCapitalize="sentences" big />
      </Field>
      <Field label="Your rating">
        <StarInput value={rating} onChange={setRating} />
      </Field>
      <Field label="Would you order it again?">
        <View style={{ flexDirection: 'row', gap: S(2) }}>
          <Chip label="Yes" icon="repeat" on={again === true} onPress={() => setAgain(again === true ? null : true)} />
          <Chip label="No" on={again === false} onPress={() => setAgain(again === false ? null : false)} />
        </View>
      </Field>
      <Field label="Note">
        <Input value={note} onChangeText={setNote} placeholder="Spice level, portion, what to change…" multiline />
      </Field>
      <Btn label={dish ? 'Save dish' : 'Add dish'} icon="checkmark" onPress={save} disabled={!ok} />
      {dish ? <Btn label="Delete dish" kind="quiet" icon="trash-outline" small onPress={() => setConfirm(true)} /> : null}
      <Confirm open={confirm} title={`Delete ${dish?.name}?`} yes="Delete" danger onYes={() => { if (dish) removeDish(dish.id); onDone(); }} onClose={() => setConfirm(false)} />
    </>
  );
}

const st = StyleSheet.create({
  big: { fontFamily: F.display, fontSize: 44, lineHeight: 50, color: C.text, letterSpacing: -1.2 },
  pager: { position: 'absolute', bottom: S(3), alignSelf: 'center', flexDirection: 'row', backgroundColor: 'rgba(255,248,238,0.9)', paddingHorizontal: S(3), height: 26, borderRadius: R.pill, alignItems: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  addSmall: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.ink, height: 36, paddingHorizontal: S(3.5), borderRadius: R.pill },
  emptyDish: { flexDirection: 'row', alignItems: 'center', gap: S(3), padding: S(4), borderRadius: R.lg, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(26,23,20,0.15)' },
  dish: { flexDirection: 'row', alignItems: 'center', gap: S(3), padding: S(2.5), paddingRight: S(4), borderRadius: 20, backgroundColor: 'rgba(255,248,238,0.6)' },
  visit: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: S(4), paddingVertical: S(2), marginTop: -S(1) },
});
