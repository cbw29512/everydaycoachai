import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { addCustomButton } from "../utils/storage";
import { COLORS, FONT_SIZES, SPACING, RADIUS, SHADOWS } from "../config/theme";
const EMOJIS=["\ud83d\udcac","\ud83c\udfe0","\ud83c\udf3f","\ud83d\udcde","\ud83c\udfb5","\ud83d\udc3e","\u271d\ufe0f","\ud83c\udf38","\ud83c\udf75","\ud83d\udcdd","\ud83c\udfaf","\u2764\ufe0f"];
const STYLES=[{key:"short",label:"Short Answer",desc:"One clear answer"},{key:"steps",label:"Step by Step",desc:"Numbered steps"},{key:"checklist",label:"Checklist",desc:"Items to check off"}];
export default function CreateButtonScreen({ navigation, settings }) {
  const [title,setTitle]=useState(""); const [purpose,setPurpose]=useState(""); const [field1,setField1]=useState(""); const [field2,setField2]=useState(""); const [style,setStyle]=useState("short"); const [emoji,setEmoji]=useState("\ud83d\udcac");
  const fs=FONT_SIZES[settings?.fontSize||"large"];
  function handleCreate() {
    if(!title.trim()){Alert.alert("Name needed","Please give your button a name.",[{text:"OK"}]);return;}
    if(!purpose.trim()){Alert.alert("Purpose needed","Please describe what this button helps with.",[{text:"OK"}]);return;}
    if(!field1.trim()){Alert.alert("Question needed","Please add at least one question.",[{text:"OK"}]);return;}
    const nb={id:`custom-${Date.now()}`,title:title.trim(),description:purpose.trim(),emoji,color:COLORS.buttonColors.custom,category:"Custom",answerStyle:style,fields:[{key:"main",label:field1.trim(),placeholder:"Type your answer here...",multiline:true},...(field2.trim()?[{key:"extra",label:field2.trim(),placeholder:"Optional extra detail...",multiline:false,optional:true}]:[])]};
    addCustomButton(nb).then(()=>Alert.alert("Button Created!",`"${nb.title}" added to your home screen.`,[{text:"Great!",onPress:()=>navigation.goBack()}]));
  }
  return (
    <SafeAreaView style={s.safe}><ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <View style={s.hdr}><TouchableOpacity onPress={()=>navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back" style={s.back}><Text style={[s.backTxt,{fontSize:fs.md}]}>Back</Text></TouchableOpacity>
        <Text style={[s.title,{fontSize:fs.xl}]}>Create Your Own Button</Text>
        <Text style={[s.sub,{fontSize:fs.md}]}>Answer 3 simple questions and your new button appears on the home screen.</Text></View>
      <View style={s.body}>
        <View style={[s.step,SHADOWS.sm]}><Text style={[s.stepNum,{fontSize:fs.sm}]}>STEP 1 OF 3</Text><Text style={[s.stepLabel,{fontSize:fs.lg}]}>What do you want to call this button?</Text>
          <TextInput style={[s.input,{fontSize:fs.md}]} value={title} onChangeText={setTitle} placeholder="Text My Granddaughter" placeholderTextColor={COLORS.textLight} maxLength={40} accessibilityLabel="Button name"/>
          <Text style={[{color:COLORS.textSecondary,fontWeight:"600",marginTop:SPACING.md,marginBottom:SPACING.sm},{ fontSize:fs.sm}]}>Pick an icon:</Text>
          <View style={s.emojiRow}>{EMOJIS.map(e=><TouchableOpacity key={e} style={[s.emojiOpt,emoji===e&&s.emojiSel]} onPress={()=>setEmoji(e)} accessibilityRole="button" accessibilityLabel={`Select icon`} accessibilityState={{selected:emoji===e}}><Text style={{fontSize:28}}>{e}</Text></TouchableOpacity>)}</View></View>
        <View style={[s.step,SHADOWS.sm]}><Text style={[s.stepNum,{fontSize:fs.sm}]}>STEP 2 OF 3</Text><Text style={[s.stepLabel,{fontSize:fs.lg}]}>What does this button help with?</Text>
          <TextInput style={[s.input,{fontSize:fs.md}]} value={purpose} onChangeText={setPurpose} placeholder="Write a short friendly message" placeholderTextColor={COLORS.textLight} maxLength={80} accessibilityLabel="Button purpose"/>
          <Text style={[s.stepLabel,{marginTop:SPACING.md,fontSize:fs.md}]}>What should the app ask first?</Text>
          <TextInput style={[s.input,{fontSize:fs.md}]} value={field1} onChangeText={setField1} placeholder="What do you want to say?" placeholderTextColor={COLORS.textLight} maxLength={80} accessibilityLabel="First question"/>
          <Text style={[s.stepLabel,{marginTop:SPACING.md,fontSize:fs.md}]}>Second question (optional):</Text>
          <TextInput style={[s.input,{fontSize:fs.md}]} value={field2} onChangeText={setField2} placeholder="Who is this for? (optional)" placeholderTextColor={COLORS.textLight} maxLength={80} accessibilityLabel="Second question optional"/></View>
        <View style={[s.step,SHADOWS.sm]}><Text style={[s.stepNum,{fontSize:fs.sm}]}>STEP 3 OF 3</Text><Text style={[s.stepLabel,{fontSize:fs.lg}]}>How should the answer look?</Text>
          {STYLES.map(o=><TouchableOpacity key={o.key} style={[s.styleOpt,style===o.key&&s.styleSel]} onPress={()=>setStyle(o.key)} accessibilityRole="radio" accessibilityLabel={`${o.label}`} accessibilityState={{checked:style===o.key}}>
            <Text style={[{color:COLORS.text,fontWeight:"700"},{ fontSize:fs.md}]}>{style===o.key?"● ":"○ "}{o.label}</Text>
            <Text style={[{color:COLORS.textSecondary,marginTop:2,marginLeft:SPACING.md},{ fontSize:fs.sm}]}>{o.desc}</Text>
          </TouchableOpacity>)}</View>
        <TouchableOpacity style={[s.createBtn,SHADOWS.md]} onPress={handleCreate} accessibilityRole="button" accessibilityLabel="Create my custom button">
          <Text style={[s.createTxt,{fontSize:fs.lg}]}>Create My Button</Text>
        </TouchableOpacity>
      </View>
    </ScrollView></SafeAreaView>
  );
}
const s=StyleSheet.create({
  safe:{flex:1,backgroundColor:COLORS.background},scroll:{flexGrow:1},
  hdr:{padding:SPACING.lg,backgroundColor:COLORS.surface,borderBottomWidth:1,borderBottomColor:COLORS.border},
  back:{marginBottom:SPACING.md},backTxt:{color:COLORS.primary,fontWeight:"700"},
  title:{fontWeight:"800",color:COLORS.text,marginBottom:SPACING.xs},sub:{color:COLORS.textSecondary,lineHeight:26},
  body:{padding:SPACING.lg},
  step:{backgroundColor:COLORS.surface,borderRadius:RADIUS.lg,padding:SPACING.lg,marginBottom:SPACING.lg},
  stepNum:{color:COLORS.primary,fontWeight:"800",letterSpacing:1,marginBottom:SPACING.xs},
  stepLabel:{color:COLORS.text,fontWeight:"700",marginBottom:SPACING.md,lineHeight:30},
  input:{backgroundColor:COLORS.background,borderWidth:2,borderColor:COLORS.border,borderRadius:RADIUS.md,padding:SPACING.md,color:COLORS.text,minHeight:56},
  emojiRow:{flexDirection:"row",flexWrap:"wrap",gap:SPACING.sm},
  emojiOpt:{width:52,height:52,borderRadius:RADIUS.md,backgroundColor:COLORS.background,alignItems:"center",justifyContent:"center",borderWidth:2,borderColor:COLORS.border},
  emojiSel:{borderColor:COLORS.primary,backgroundColor:COLORS.primaryLight},
  styleOpt:{padding:SPACING.md,borderRadius:RADIUS.md,borderWidth:2,borderColor:COLORS.border,marginBottom:SPACING.sm,backgroundColor:COLORS.background},
  styleSel:{borderColor:COLORS.primary,backgroundColor:COLORS.primaryLight},
  createBtn:{backgroundColor:COLORS.primary,borderRadius:RADIUS.lg,padding:SPACING.lg,alignItems:"center",minHeight:64,justifyContent:"center",marginBottom:SPACING.xxl},
  createTxt:{color:"#FFF",fontWeight:"800"},
});