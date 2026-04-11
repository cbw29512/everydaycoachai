import React, { useState, useEffect } from "react";
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS, FONT_SIZES, SPACING, RADIUS, SHADOWS } from "../config/theme";
import { loadSavedResults, deleteSavedResult } from "../utils/storage";
export default function SavedScreen({ navigation, settings }) {
  const [results,setResults]=useState([]);
  const fs=FONT_SIZES[settings?.fontSize||"large"];
  useEffect(()=>{ const u=navigation.addListener("focus",load); load(); return u; },[navigation]);
  async function load() { setResults(await loadSavedResults()); }
  function confirmDelete(id,title) { Alert.alert("Delete this?",`"${title}" will be removed.`,[{text:"Cancel",style:"cancel"},{text:"Delete",style:"destructive",onPress:async()=>setResults(await deleteSavedResult(id))}]); }
  const renderItem=({item})=>(<View style={[s.card,SHADOWS.sm]}>
    <View style={s.cHdr}><Text style={{fontSize:28,marginRight:SPACING.sm}}>{item.buttonEmoji}</Text><View style={{flex:1}}><Text style={[s.cTitle,{fontSize:fs.md}]}>{item.buttonTitle}</Text><Text style={[s.cDate,{fontSize:fs.xs}]}>{item.savedAt}</Text></View>
      <TouchableOpacity onPress={()=>confirmDelete(item.id,item.buttonTitle)} accessibilityRole="button" accessibilityLabel={`Delete ${item.buttonTitle}`} hitSlop={{top:8,bottom:8,left:8,right:8}}><Text style={{fontSize:20}}>🗑️</Text></TouchableOpacity></View>
    <Text style={[s.cAsked,{fontSize:fs.sm}]}>{item.asked}</Text>
    <View style={s.ansBlock}><Text style={[s.ansTxt,{fontSize:fs.md}]} selectable numberOfLines={6}>{item.answer}</Text></View>
    <View style={s.nextBlock}><Text style={[s.nextLabel,{fontSize:fs.xs}]}>NEXT STEP</Text><Text style={[s.nextTxt,{fontSize:fs.sm}]}>{item.next}</Text></View>
  </View>);
  return(<SafeAreaView style={s.safe}>
    <View style={s.hdr}><Text style={[s.hTitle,{fontSize:fs.xl}]}>Saved Results</Text><Text style={[s.hSub,{fontSize:fs.sm}]}>Answers you saved for later</Text></View>
    {results.length===0?(<View style={s.empty}><Text style={{fontSize:64}}>💾</Text><Text style={[s.eTitle,{fontSize:fs.lg}]}>Nothing saved yet</Text><Text style={[s.eSub,{fontSize:fs.md}]}>When you get a helpful answer, tap Save This and it will appear here.</Text></View>):
    (<FlatList data={results} renderItem={renderItem} keyExtractor={i=>i.id} contentContainerStyle={s.list} showsVerticalScrollIndicator={false}/>)}
  </SafeAreaView>);
}
const s=StyleSheet.create({
  safe:{flex:1,backgroundColor:COLORS.background},hdr:{paddingHorizontal:SPACING.lg,paddingTop:SPACING.md,paddingBottom:SPACING.sm},
  hTitle:{fontWeight:"800",color:COLORS.text},hSub:{color:COLORS.textSecondary,marginTop:2},
  list:{padding:SPACING.lg,paddingBottom:SPACING.xxl},
  card:{backgroundColor:COLORS.surface,borderRadius:RADIUS.lg,padding:SPACING.lg,marginBottom:SPACING.lg},
  cHdr:{flexDirection:"row",alignItems:"center",marginBottom:SPACING.sm},cTitle:{fontWeight:"800",color:COLORS.text},cDate:{color:COLORS.textLight,marginTop:2},
  cAsked:{color:COLORS.textSecondary,fontStyle:"italic",marginBottom:SPACING.sm,lineHeight:22},
  ansBlock:{backgroundColor:COLORS.successLight,borderRadius:RADIUS.md,padding:SPACING.md,marginBottom:SPACING.sm,borderLeftWidth:4,borderLeftColor:COLORS.success},
  ansTxt:{color:COLORS.text,lineHeight:26},
  nextBlock:{backgroundColor:COLORS.warningLight,borderRadius:RADIUS.md,padding:SPACING.md,borderLeftWidth:4,borderLeftColor:COLORS.warning},
  nextLabel:{color:COLORS.warning,fontWeight:"800",letterSpacing:1,marginBottom:4},nextTxt:{color:COLORS.text,lineHeight:22},
  empty:{flex:1,alignItems:"center",justifyContent:"center",padding:SPACING.xl},
  eTitle:{fontWeight:"800",color:COLORS.text,marginTop:SPACING.md,marginBottom:SPACING.sm},eSub:{color:COLORS.textSecondary,textAlign:"center",lineHeight:28},
});