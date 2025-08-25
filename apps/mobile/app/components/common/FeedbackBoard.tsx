import React, { useEffect, useMemo, useState } from 'react'
import { View, Text, StyleSheet, TouchableOpacity, TextInput, FlatList, Alert } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import feedbackService, { FeedbackItem } from '../../services/feedbackService'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'

type FeedbackCategory = 'Feature' | 'Bug' | 'UI' | 'Other'

// FeedbackItem imported from service

interface FeedbackBoardProps {
  onClose: () => void
}

const STORAGE_KEY = 'feedback_board_items' // legacy local cache

export default function FeedbackBoard({ onClose }: FeedbackBoardProps) {
  const [items, setItems] = useState<FeedbackItem[]>([])
  const [filter, setFilter] = useState<FeedbackCategory | 'All'>('All')
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<FeedbackCategory>('Feature')
  const [saving, setSaving] = useState(false)
  const [showCategoryPicker, setShowCategoryPicker] = useState(false)

  const filteredItems = useMemo(() => {
    const base = filter === 'All' ? items : items.filter(i => i.category === filter)
    return [...base].sort((a, b) => b.votes - a.votes || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }, [items, filter])

  const load = async () => {
    try {
      const remote = await feedbackService.list()
      if (remote && Array.isArray(remote)) {
        setItems(remote)
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(remote))
        return
      }
    } catch {}
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed: FeedbackItem[] = JSON.parse(raw)
        if (Array.isArray(parsed)) setItems(parsed)
      }
    } catch {}
  }

  const persist = async (next: FeedbackItem[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {}
  }

  useEffect(() => { load() }, [])

  const handleAdd = async () => {
    if (!title.trim()) {
      Alert.alert('Title required', 'Please enter a short title for your feedback.')
      return
    }
    try {
      setSaving(true)
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
      const created = await feedbackService.create({ title: title.trim(), description: description.trim() || undefined })
      const next = created ? [created, ...items] : items
      setItems(next)
      await persist(next)
      setTitle('')
      setDescription('')
      setCategory('Feature')
      setShowForm(false)
    } finally {
      setSaving(false)
    }
  }

  const handleVote = async (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    try {
      const updated = await feedbackService.vote(id, 1)
      if (updated) {
        const next = items.map(i => (i.id === id ? { ...i, votes: updated.votes ?? i.votes } : i))
        setItems(next)
        persist(next)
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to vote')
    }
  }

  const handleDelete = async (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    const next = items.filter(i => i.id !== id)
    setItems(next)
    persist(next)
  }

  const renderItem = ({ item }: { item: FeedbackItem }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{item.title}</Text>
        <TouchableOpacity onPress={() => handleDelete(item.id)} hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}>
          <MaterialCommunityIcons name="close" size={18} color="#666" />
        </TouchableOpacity>
      </View>
      {item.description ? <Text style={styles.cardDesc}>{item.description}</Text> : null}
      <View style={styles.cardFooter}>
        <View style={styles.chip}>
          <Text style={styles.chipText}>{item.category}</Text>
        </View>
        <Text style={styles.dateText}>{new Date(item.createdAt).toLocaleDateString()}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <TouchableOpacity style={styles.voteBtn} onPress={() => handleVote(item.id)}>
            <MaterialCommunityIcons name="arrow-up-bold" size={16} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.voteText}>{item.votes ?? 0}</Text>
          <TouchableOpacity style={styles.voteBtn} onPress={() => feedbackService.vote(item.id, -1).then(updated => { if (updated) { const next = items.map(i => (i.id === item.id ? { ...i, votes: updated.votes ?? i.votes } : i)); setItems(next); persist(next); } }).catch(() => Alert.alert('Error','Failed to vote'))}>
            <MaterialCommunityIcons name="arrow-down-bold" size={16} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  )

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={onClose}>
          <MaterialCommunityIcons name="arrow-left" size={22} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Feedback Board</Text>
        <TouchableOpacity style={styles.iconBtn} onPress={() => setShowForm(v => !v)}>
          <MaterialCommunityIcons name={showForm ? 'chevron-up' : 'plus'} size={22} color="#6D28D9" />
        </TouchableOpacity>
      </View>

      {/* Filters */}
      <View style={styles.filters}>
        {(['All', 'Feature', 'Bug', 'UI', 'Other'] as const).map(f => (
          <TouchableOpacity key={f} style={[styles.filterChip, filter === f && styles.filterChipActive]} onPress={() => setFilter(f)}>
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Form */}
      {showForm && (
        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Title (brief)"
            placeholderTextColor="#888"
            value={title}
            onChangeText={setTitle}
          />

          {/* Category selector between title and description */}
          <View>
            <Text style={styles.selectorLabel}>What kind of feedback is this? bug report, feature request, etc.</Text>
            <TouchableOpacity
              style={styles.selector}
              onPress={() => setShowCategoryPicker(v => !v)}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name="tag-outline" size={18} color="#9ca3af" />
              <Text style={styles.selectorText}>{category}</Text>
              <MaterialCommunityIcons name={showCategoryPicker ? 'chevron-up' : 'chevron-down'} size={18} color="#9ca3af" />
            </TouchableOpacity>
            {showCategoryPicker && (
              <View style={styles.selectorMenu}>
                {(['Feature', 'Bug', 'UI', 'Other'] as const).map(c => (
                  <TouchableOpacity
                    key={c}
                    style={styles.selectorOption}
                    onPress={() => {
                      setCategory(c)
                      setShowCategoryPicker(false)
                    }}
                  >
                    <Text style={styles.selectorOptionText}>{c}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          <TextInput
            style={[styles.input, styles.inputMultiline]}
            placeholder="Description (optional)"
            placeholderTextColor="#888"
            multiline
            numberOfLines={4}
            value={description}
            onChangeText={setDescription}
          />

          <TouchableOpacity style={[styles.submitBtn, saving && { opacity: 0.7 }]} onPress={handleAdd} disabled={saving}>
            <Text style={styles.submitText}>{saving ? 'Saving...' : 'Submit feedback'}</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* List */}
      <FlatList
        data={filteredItems}
        keyExtractor={(i) => i.id}
        renderItem={renderItem}
        contentContainerStyle={filteredItems.length === 0 ? { flexGrow: 1, justifyContent: 'center', alignItems: 'center' } : { paddingBottom: 24 }}
        ListEmptyComponent={<Text style={{ color: '#666' }}>No feedback yet. Be the first!</Text>}
        showsVerticalScrollIndicator={false}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  iconBtn: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#1a1a1a',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  filters: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 8,
  },
  filterChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#222',
  },
  filterChipActive: {
    backgroundColor: '#6D28D9',
    borderColor: '#6D28D9',
  },
  filterText: {
    color: '#aaa',
    fontSize: 12,
    fontWeight: '600',
  },
  filterTextActive: {
    color: '#fff',
  },
  form: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  input: {
    backgroundColor: '#0f0f0f',
    borderColor: '#222',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#fff',
    marginBottom: 10,
  },
  inputMultiline: {
    height: 100,
    textAlignVertical: 'top',
  },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#0f0f0f',
    borderColor: '#222',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  selectorLabel: {
    color: '#9ca3af',
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 6,
  },
  selectorText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  selectorMenu: {
    backgroundColor: '#0f0f0f',
    borderColor: '#222',
    borderWidth: 1,
    borderRadius: 10,
    marginBottom: 10,
    overflow: 'hidden',
  },
  selectorOption: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  selectorOptionText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  submitBtn: {
    backgroundColor: '#6D28D9',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  submitText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  card: {
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: '#0b0b0b',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1f1f1f',
    padding: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  cardTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    paddingRight: 12,
  },
  cardDesc: {
    color: '#ccc',
    fontSize: 14,
    marginBottom: 10,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chip: {
    backgroundColor: '#111',
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#222',
  },
  chipText: {
    color: '#9ca3af',
    fontSize: 12,
    fontWeight: '600',
  },
  dateText: {
    color: '#666',
    fontSize: 12,
    flex: 1,
    textAlign: 'center',
  },
  voteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#222',
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  voteText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
})


