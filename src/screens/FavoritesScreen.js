import React, { useState, useEffect } from "react";
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BUILT_IN_BUTTONS } from "../config/buttonConfig";
import { COLORS, FONT_SIZES, SPACING, RADIUS, BUTTON_HEIGHT, SHADOWS } from "../config/theme";
import { loadCustomButtons, loadFavorites } from "../utils/storage";
export default function FavoritesScreen({ navigation, settings }) {
  const [favBtns,setFavBtns]=useState([]);
  const fs=FONT_SIZES[settings?.fontSize||"large"];
  useEffect(()=>{ const u=navigation.addListener("focus",load); load(); return u; },[navigation]);
  async function load() { const [c,ids]=await Promise.all([loadCustomButtons(),loadFavorites()]); setFavBtns([...BUILT_IN_BUTTONS,...c].filter(b=>ids.includes(b.id))); }
  const renderButton=({item})=>{const bg=item.color||COLORS.buttonColors.custom; return(
    <View style={s.bWrap}><TouchableOpacity style={[s.btn,{backgroundColor:bg},SHADOWS.md]} onPress={()=>navigation.navigate("Flow",{button:item})} accessibilityRole="button" accessibilityLabel={`${item.title}. ${item.description}`} activeOpacity={0.85}>
      <Text style={{fontSize:fs.emoji}} accessibilityElementsHidden>{item.emoji||"\u2b50"}</Text>
      <Text style={[s.bTitle,{fontSize:fs.buttonLabel}]} numberOfLines={2}>{item.title}</Text>
      <Text style={[s.bDesc,{fontSize:fs.buttonDesc}]} numberOfLines={2}>{item.description}</Text>
    </TouchableOpacity></View>);};
  return(<SafeAreaView style={s.safe}>
    <View style={s.hdr}><Text style={[s.hTitle,{fontSize:fs.xl}]}>My Favorites</Text><Text style={[s.hSub,{fontSize:fs.sm}]}>Your starred buttons for quick access</Text></View>
    {favBtns.length===0?(<View style={s.empty}><Text style={{fontSize:64}}>☆</Text><Text style={[s.eTitle,{fontSize:fs.lg}]}>No favorites yet</Text><Text style={[s.eSub,{fontSize:fs.md}]}>Go to the Home tab and tap the star on any button to add it here.</Text></View>):
    (<FlatList data={favBtns} renderItem={renderButton} keyExtractor={i=>i.id} numColumns={2} contentContainerStyle={s.grid} columnWrapperStyle={s.row} showsVerticalScrollIndicator={false}/>)}
  </SafeAreaView>);
}
const s=StyleSheet.create({
  safe:{flex:1,backgroundColor:COLORS.background},hdr:{paddingHorizontal:SPACING.lg,paddingTop:SPACING.md,paddingBottom:SPACING.sm},
  hTitle:{fontWeight:"800",color:COLORS.text},hSub:{color:COLORS.textSecondary,marginTop:2},
  grid:{paddingHorizontal:SPACING.md,paddingBottom:SPACING.xxl},row:{justifyContent:"space-between",marginBottom:SPACING.md},
  bWrap:{width:"48%"},btn:{height:BUTTON_HEIGHT,borderRadius:RADIUS.lg,padding:SPACING.md,justifyContent:"flex-end"},
  bTitle:{color:"#FFF",fontWeight:"800",lineHeight:26},bDesc:{color:"rgba(255,255,255,0.85)",marginTop:2,lineHeight:20},
  empty:{flex:1,alignItems:"center",justifyContent:"center",padding:SPACING.xl},
  eTitle:{fontWeight:"800",color:COLORS.text,marginBottom:SPACING.sm},eSub:{color:COLORS.textSecondary,textAlign:"center",lineHeight:28},
});