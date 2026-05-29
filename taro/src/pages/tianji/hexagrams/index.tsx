import { useState, useMemo } from 'react';
import { View, Text, ScrollView, Input } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { HEXAGRAMS, TRIGRAMS } from '../../../../../lib/nihai';
import BackNav from '../../../components/BackNav/index';
import './index.css';

const ELEMENTS = ['金', '木', '水', '火', '土'];
const ELEM_COLORS: Record<string, string> = {
  '金': '#f0d68a', '木': '#7bc96f', '水': '#5ba3d9', '火': '#e8726a', '土': '#c9a76e',
};

function trigramSymbol(name: string): string {
  return TRIGRAMS.find(t => t.name === name)?.symbol || '';
}

export default function HexagramsPage() {
  const [filterUpper, setFilterUpper] = useState('');
  const [filterLower, setFilterLower] = useState('');
  const [filterElem, setFilterElem] = useState('');
  const [search, setSearch] = useState('');
  const [openFilter, setOpenFilter] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return HEXAGRAMS.filter(h => {
      if (filterUpper && h.upper !== filterUpper) return false;
      if (filterLower && h.lower !== filterLower) return false;
      if (filterElem) {
        const uElem = TRIGRAMS.find(t => t.name === h.upper)?.element;
        const lElem = TRIGRAMS.find(t => t.name === h.lower)?.element;
        if (uElem !== filterElem && lElem !== filterElem) return false;
      }
      if (search) {
        const q = search.toLowerCase();
        if (!h.name.includes(q) && !h.composition.includes(q) && !h.meaning.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [filterUpper, filterLower, filterElem, search]);

  const hasFilter = filterUpper || filterLower || filterElem || search;

  const renderDropdown = (label: string, current: string, options: { value: string; label: string }[], onChange: (v: string) => void) => (
    <View className="hx-filter-wrapper">
      <View
        className={`hx-filter-chip ${current ? 'active' : ''}`}
        onClick={() => setOpenFilter(openFilter === label ? null : label)}
      >
        <Text>{current ? `${label}: ${current}` : label}</Text>
      </View>
      {openFilter === label && (
        <View className="hx-dropdown">
          {options.map(opt => (
            <View
              key={opt.value}
              className={`hx-dropdown-item ${opt.value === current ? 'active' : ''}`}
              onClick={() => { onChange(opt.value === current ? '' : opt.value); setOpenFilter(null); }}
            >
              <Text>{opt.label}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );

  return (
    <ScrollView className="page hx-page" scrollY>
      <BackNav title="六十四卦" />

      {/* Search */}
      <View className="hx-search">
        <Input
          className="hx-search-input"
          placeholder="搜索卦名、卦象、卦辞…"
          value={search}
          onInput={e => setSearch(e.detail.value)}
        />
      </View>

      {/* Filters */}
      <View className="hx-filters">
        {renderDropdown('上卦', filterUpper, TRIGRAMS.map(t => ({ value: t.name, label: `${t.symbol} ${t.name}` })), setFilterUpper)}
        {renderDropdown('下卦', filterLower, TRIGRAMS.map(t => ({ value: t.name, label: `${t.symbol} ${t.name}` })), setFilterLower)}
        {renderDropdown('五行', filterElem, ELEMENTS.map(e => ({ value: e, label: e })), setFilterElem)}
        {hasFilter && (
          <Text className="hx-clear" onClick={() => { setFilterUpper(''); setFilterLower(''); setFilterElem(''); setSearch(''); }}>
            清除
          </Text>
        )}
      </View>

      {/* Grid */}
      <View className="hx-grid">
        {filtered.map(h => {
          const uSym = trigramSymbol(h.upper);
          const lSym = trigramSymbol(h.lower);
          const uElem = TRIGRAMS.find(t => t.name === h.upper)?.element || '';
          const lElem = TRIGRAMS.find(t => t.name === h.lower)?.element || '';
          return (
            <View
              key={h.number}
              className="hx-card"
              onClick={() => Taro.navigateTo({ url: `/pages/tianji/hexagram-detail/index?number=${h.number}` })}
            >
              <Text className="hx-card-num">#{h.number}</Text>
              <Text className="hx-card-symbol">{uSym}{lSym}</Text>
              <Text className="hx-card-name">{h.name}</Text>
              <Text className="hx-card-comp">{h.composition}</Text>
              <View className="hx-card-elems">
                <Text className="hx-card-elem" style={{ background: `${ELEM_COLORS[uElem]}20`, color: uElem }}>{uElem}</Text>
                <Text className="hx-card-elem" style={{ background: `${ELEM_COLORS[lElem]}20`, color: lElem }}>{lElem}</Text>
              </View>
            </View>
          );
        })}
      </View>

      {filtered.length === 0 && (
        <View className="hx-empty">
          <Text>无匹配卦象</Text>
        </View>
      )}

      <View className="hx-count">
        <Text>{filtered.length} / {HEXAGRAMS.length} 卦</Text>
      </View>
    </ScrollView>
  );
}
