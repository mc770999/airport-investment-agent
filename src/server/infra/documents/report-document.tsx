import { Document, Link, Page, renderToBuffer, StyleSheet, Text, View } from '@react-pdf/renderer';
import { lexer, type Token, type Tokens } from 'marked';
import type { ReactNode } from 'react';

const styles = StyleSheet.create({
  page: { padding: 48, fontFamily: 'Helvetica', fontSize: 11, lineHeight: 1.45 },
  block: { marginBottom: 8 },
  item: { flexDirection: 'row', marginBottom: 3 },
  mark: { width: 18 },
  fill: { flex: 1 },
  quote: { marginBottom: 8, paddingLeft: 10, borderLeft: '2pt solid #cccccc' },
  code: { fontFamily: 'Courier' },
  line: { marginVertical: 8, borderBottom: '1pt solid #cccccc' },
  row: { flexDirection: 'row', borderBottom: '1pt solid #dddddd' },
  cell: { flex: 1, paddingVertical: 4, paddingRight: 6 },
  bold: { fontFamily: 'Helvetica-Bold' },
  italic: { fontFamily: 'Helvetica-Oblique' },
});

const HEADING_SIZES = [22, 17, 14, 12, 11, 11];

const PLAIN_CHARACTERS: Record<string, string> = { '→': '->', '←': '<-', '≥': '>=', '≤': '<=', '≈': '~', '−': '-', '\u202f': ' ', '\u2009': ' ', '\u2011': '-' };
const withPlainCharacters = (text: string) => text.replace(/[→←≥≤≈−\u202f\u2009\u2011]/g, (character) => PLAIN_CHARACTERS[character]);

function inline(tokens: Token[] = []): ReactNode[] {
  return tokens.map((token, i) => {
    switch (token.type) {
      case 'strong': return <Text key={i} style={styles.bold}>{inline(token.tokens)}</Text>;
      case 'em': return <Text key={i} style={styles.italic}>{inline(token.tokens)}</Text>;
      case 'codespan': return <Text key={i} style={styles.code}>{token.text}</Text>;
      case 'link': return <Link key={i} src={token.href}>{inline(token.tokens)}</Link>;
      case 'br': return '\n';
      default: return 'tokens' in token && token.tokens ? inline(token.tokens) : 'text' in token ? token.text : token.raw;
    }
  });
}

const listItem = (list: Tokens.List, item: Tokens.ListItem, i: number) => (
  <View key={i} style={styles.item}>
    <Text style={styles.mark}>{list.ordered ? `${Number(list.start || 1) + i}.` : '•'}</Text>
    <View style={styles.fill}>{blocks(item.tokens)}</View>
  </View>
);

const tableRow = (cells: Tokens.TableCell[], key: number | string) => (
  <View key={key} style={styles.row} wrap={false}>
    {cells.map(({ tokens, header, align }, i) => <Text key={i} style={[styles.cell, { textAlign: align ?? 'left' }, header ? styles.bold : {}]}>{inline(tokens)}</Text>)}
  </View>
);

function blocks(tokens: Token[]): ReactNode[] {
  return tokens.map((token, i) => {
    switch (token.type) {
      case 'space': return null;
      case 'heading': return <Text key={i} minPresenceAhead={40} style={[styles.block, styles.bold, { fontSize: HEADING_SIZES[token.depth - 1], lineHeight: 1.2 }]}>{inline(token.tokens)}</Text>;
      case 'list': return <View key={i} style={styles.block}>{(token as Tokens.List).items.map((item, place) => listItem(token as Tokens.List, item, place))}</View>;
      case 'table': return <View key={i} style={styles.block}>{[tableRow(token.header, 'header'), ...(token as Tokens.Table).rows.map(tableRow)]}</View>;
      case 'blockquote': return <View key={i} style={styles.quote}>{blocks(token.tokens ?? [])}</View>;
      case 'code': return <Text key={i} style={[styles.block, styles.code]}>{token.text}</Text>;
      case 'hr': return <View key={i} style={styles.line} />;
      case 'text': return <Text key={i}>{inline([token])}</Text>;
      default: return <Text key={i} style={styles.block}>{inline([token])}</Text>;
    }
  });
}

export const pdfDocument = (title: string, markdown: string, { wide = false } = {}): Promise<Buffer> =>
  renderToBuffer(<Document title={title}><Page size="LETTER" orientation={wide ? 'landscape' : 'portrait'} style={styles.page}>{blocks(lexer(withPlainCharacters(markdown)))}</Page></Document>);
