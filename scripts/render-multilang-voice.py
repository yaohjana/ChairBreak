# SPDX-License-Identifier: AGPL-3.0-only
# © 2026 Dennis.Z. Offline multilingual voice generator for ChairBreak (zh-CN, en, ja).
"""Generates natural per-language MP3 voice cues using distinct neural voices:
- zh-CN: zh-CN-XiaoxiaoNeural -> src/voice-cn/
- en:    en-US-AriaNeural     -> src/voice-en/
- ja:    ja-JP-NanamiNeural   -> src/voice-ja/
"""
import asyncio
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent

VOICES = {
    "cn": ("zh-CN-XiaoxiaoNeural", "-8%"),
    "en": ("en-US-AriaNeural", "-8%"),
    "ja": ("ja-JP-NanamiNeural", "-8%"),
}

PROMPTS = {
    "cn": {
        "settle": "先坐稳，双脚平放在地上。脚尖贴地，轮流抬起脚跟，再慢慢放下。",
        "warm": "双手扶着椅子两侧。左右脚轮流抬起，先从小步开始。",
        "sway": "右脚往右边轻点，再收回来。换左脚，上身坐稳。",
        "march": "扶住椅子，轻轻抬起右边的膝盖。放下，再换左边。",
        "reach": "双脚踩稳。左右手轮流往前轻推，再慢慢收回来。",
        "heel": "一只脚往前伸，脚跟轻点地面，再收回来。换边试试。",
        "swing": "原地轻轻踏步，双手自然前后摆动。需要的话，就扶着椅子。",
        "slow": "双手扶着椅子。脚步慢下来，越走越小步，自然呼吸。",
        "relax": "双脚轮流抬起脚跟，再慢慢放回地面。放松肩膀。",
        "rest": "放慢动作，也可以坐着休息一下。",
        "ready": "这一段结束了。准备好了，再按开始下一段。",
        "end": "时间到了。放松肩膀，休息一下，辛苦了。",
        "hand-open": "轻轻张开手掌，慢慢收拢，拇指留在外面。辛苦了，让双手喘口气。",
        "wrist-sway": "掌心朝下，手腕轻轻往左移，回正，再往右移。慢慢来就好。",
        "forearm-turn": "手肘靠近身旁，掌心慢慢翻朝上，再转回朝下。感受前臂放松。",
        "arm-reach": "左右手轮流往前轻推，再慢慢收回。不用伸到最直，舒服就好。",
        "shoulder-lift": "吸气肩膀微微抬起，吐气慢慢放沉。把刚刚的紧绷放下来。",
        "shoulder-roll": "双肩慢慢往后绕小圈，喘口气再换方向。动作越小越容易放松。",
        "neck-turn": "肩膀放松，头慢慢转向左边，回正再换右边。不用手压，舒服就好。",
        "chest-open": "双肩微微往后下方带，胸口轻轻展开，顺顺吸口气，再放松回来。",
        "torso-turn": "双手轻叠胸前，臀部坐稳，上身微微向左转，回正再换右边。",
        "back-stretch": "双脚踩稳，肩胛骨轻轻往中间靠，背脊自然拉长，再柔和放回。",
        "toe-spread": "双脚平放，在鞋里轻轻张开脚趾，再慢慢放松。太紧就跳过没关系。",
        "forefoot-lift": "脚跟留在地上，轮流轻抬前脚掌再放回。让久坐的双脚醒一醒。",
        "heel-lift": "前脚掌踩稳，轻轻抬起脚跟再慢慢放下。保持自然呼吸。",
        "ankle-flex": "坐稳扶好，一脚往前伸一点，脚尖轻勾再向前伸，放回换脚。",
        "knee-extend": "坐稳扶好，一边小腿慢慢往前伸，停一下放回。不锁死膝盖。",
        "hip-lift": "双手扶稳椅面，一脚轻轻离地，放稳再换脚。觉得累随时可以停。",
        "glute-shift": "双脚踩稳，重心温和移向左边停一下，回中再移向右边，换换支撑。",
        "face-relax": "松开紧皱的眉间与脸颊，嘴唇自然放松，上下牙齿微微分开。",
        "sense-breath": "听一个周围的声音，再留意一次自然呼吸，感受鼻边柔和的气流。",
        "eye-far": "把视线离开屏幕，温柔看看远方约二十秒。安心休息，准备好再回来。",
        "bottle-press": "双手轻握水瓶放在胸前，吸气慢慢往前平送，吐气柔和收回。",
        "bottle-roll": "把盖紧的水瓶横放桌上，掌心轻轻靠着前后滚动，放松前臂再换手。",
        "desk-slide": "放开鼠标与键盘，双手掌心贴桌面，吐气往前滑推伸展背部，吸气滑回。",
        "chair-tall": "双脚踩稳，双手轻扶椅面两侧，温和把背脊向上拉长，再慢慢放松。",
        "screen-far": "先看看屏幕四个边角，再把视线越过屏幕望向远处，温柔眨眨眼休息。",
        "desk-rest": "双手离开键盘鼠标，前臂轻靠桌面掌心朝上，吐气让双肩慢慢下沉。",
        "breath-even": "双手轻放腹部或桌缘，跟着节拍四拍柔和吸气，四拍慢慢吐气，不憋气。",
        "breath-long": "坐稳放松双肩，跟着节拍四拍轻轻吸气，再用六拍慢慢把气吐长。",
        "eye-end": "视线休息时间到了，不急，准备好再看回屏幕。辛苦了。",
    },
    "en": {
        "settle": "Sit tall with feet flat. Keep your toes on the floor and gently lift your heels, one at a time.",
        "warm": "Hold the sides of your chair. Gently lift one foot, then the other, starting with small easy steps.",
        "sway": "Tap your right foot lightly to the side and bring it back, then switch to the left. Keep your torso steady.",
        "march": "Hold the chair gently and lift one knee a little, lower it softly, then switch sides.",
        "reach": "Keep both feet grounded. Gently reach one hand forward, draw it back slowly, and alternate.",
        "heel": "Extend one leg forward to tap your heel lightly on the floor, then return. Try the other side.",
        "swing": "March lightly in place while swinging your arms naturally. Hold the chair anytime for balance.",
        "slow": "Rest your hands on the chair. Gradually make your steps smaller and slower, and breathe naturally.",
        "relax": "Gently lift your heels one by one, lower them softly, and let your shoulders drop.",
        "rest": "Slow down gently, or simply sit and rest for a moment.",
        "ready": "Step complete. Take a breath, and press start whenever you are ready for the next one.",
        "end": "Time is up. Relax your shoulders and take a calm rest. Nice job taking care of yourself.",
        "hand-open": "Open both palms wide, gently curl your fingers with thumbs outside, then open again. Give your typing hands a breather.",
        "wrist-sway": "Palms facing down, gently glide your wrists left, center, then right. Move slowly and comfortably.",
        "forearm-turn": "Keep elbows near your sides. Slowly turn your palms up, pause, then turn back down. Feel your forearms soften.",
        "arm-reach": "Reach one arm gently forward and draw it back, alternating sides. No need to lock your elbows.",
        "shoulder-lift": "Inhale to lift your shoulders slightly, then exhale and let them sink down. Release the tension you have been holding.",
        "shoulder-roll": "Roll both shoulders slowly in small backward circles, pause to breathe, then gently reverse.",
        "neck-turn": "Relax your shoulders. Slowly turn your head to look left, return to center, then look right. Easy and gentle.",
        "chest-open": "Draw your shoulders slightly back and down, letting your chest open softly as you take a calm breath.",
        "torso-turn": "Cross your hands lightly over your chest. Keep your hips steady and turn your upper body gently left, then right.",
        "back-stretch": "Feet flat on the floor. Gently draw your shoulder blades closer as your spine lengthens, then relax.",
        "toe-spread": "Feet flat inside your shoes. Gently spread your toes wide, then let them soften. Skip if your shoes feel snug.",
        "forefoot-lift": "Keep your heels grounded and alternate lifting the front of each foot quietly. Wake up your tired legs.",
        "heel-lift": "Keep the balls of your feet down, gently raise your heels, and lower them slowly while breathing naturally.",
        "ankle-flex": "Hold the chair steady. Extend one foot slightly, flex your toes up, point forward, then switch sides.",
        "knee-extend": "Sit steady and slowly extend one lower leg forward, pause, and lower gently without locking your knee.",
        "hip-lift": "Hold both sides of your chair and lift one foot just slightly off the floor, lower calmly, then switch.",
        "glute-shift": "Feet grounded. Gently shift your weight to your left sit bone, pause, then shift softly to the right.",
        "face-relax": "Soften your forehead and cheeks. Let your lips relax and allow your upper and lower teeth to part slightly.",
        "sense-breath": "Listen calmly to one sound around you, then notice a single natural breath flowing gently past your nose.",
        "eye-far": "Look away from your screen toward something far away for twenty seconds. Rest your eyes and return when ready.",
        "bottle-press": "Hold a closed water bottle lightly at chest level. Inhale to press gently forward, exhale to draw back.",
        "bottle-roll": "Lay a closed bottle on your desk. Rest one palm lightly on top and roll it back and forth, then switch hands.",
        "desk-slide": "Step off your keyboard and mouse. Slide your palms gently forward along the desk to lengthen your back, then slide back.",
        "chair-tall": "Feet flat, hands on the chair sides. Gently lengthen your spine upward and widen your chest, then soften.",
        "screen-far": "Softly trace the corners of your monitor, then lift your gaze past the screen into the distance and blink gently.",
        "desk-rest": "Leave the keyboard and mouse. Rest your forearms on the desk with palms up, and exhale as your shoulders sink.",
        "breath-even": "Rest your hands comfortably. Follow the beat: inhale gently for four beats, exhale slowly for four beats. Never hold your breath.",
        "breath-long": "Relax your shoulders. Inhale softly for four beats, then lengthen your exhale for six slow beats.",
        "eye-end": "Your eye rest is complete. Take your time returning to the screen. Well done.",
    },
    "ja": {
        "settle": "安定した姿勢で両足を床につけましょう。つま先をつけたまま、交互にゆっくりかかとを上げ下げします。",
        "warm": "椅子の両端を軽く持ちましょう。小さな歩幅で、左右の足を交互にゆっくり上げます。",
        "sway": "右足を外へ軽くタップして戻し、次は左足です。上体は楽に安定させましょう。",
        "march": "椅子を支えながら、右ひざを軽く上げて下ろし、次は左ひざです。無理なく続けましょう。",
        "reach": "両足を床につけて、左右の手を交互に前へやさしく押し出し、ゆっくり戻します。",
        "heel": "片足を前へ伸ばしてかかとを床に軽くつけ、戻します。反対側もゆっくり行いましょう。",
        "swing": "その場で軽く足踏みしながら、腕を自然に振ります。必要なときは椅子を支えてください。",
        "slow": "椅子の座面を支えながら、足踏みをだんだん小さくゆっくりにして、自然に呼吸しましょう。",
        "relax": "左右交互にかかとをゆっくり上げ下げして、肩の力をふわっと抜きます。",
        "rest": "少しペースを落とすか、そのまま座ってひと息つきましょう。",
        "ready": "このステップは完了です。準備ができたら、次をスタートしてください。",
        "end": "時間になりました。肩の力を抜いて、少し休みましょう。おつかれさまでした。",
        "hand-open": "手のひらをやさしく広げ、親指を外にしたまま指を丸めて、また開きます。よく頑張った手を休めましょう。",
        "wrist-sway": "手のひらを下に向けて、手首を左、中央、右へとやさしく動かします。ゆっくりで大丈夫です。",
        "forearm-turn": "ひじを体側につけて、手のひらをゆっくり上へ向け、また下へ戻します。前腕がほぐれるのを感じましょう。",
        "arm-reach": "左右の腕を交互に前へやさしく伸ばし、ゆっくり戻します。伸ばしきらず心地よい範囲でどうぞ。",
        "shoulder-lift": "息を吸いながら肩を少し上げ、吐きながらストンと下ろします。たまった緊張を息と一緒に手放しましょう。",
        "shoulder-roll": "両肩で後ろ向きに小さな円を描き、ひと息ついて反対回しにします。小さく動かすほどほぐれます。",
        "neck-turn": "肩の力を抜いて、ゆっくり左を見て正面に戻り、次は右を見ます。手で押さず、やさしい動きで。",
        "chest-open": "両肩を少し後ろ下へ引き、胸元を軽く開いて、楽にひと息吸ってから戻します。",
        "torso-turn": "胸の前で手を軽く重ね、腰を安定させて上体を左へ少しひねり、正面に戻って右へ。",
        "back-stretch": "足裏を床につけ、肩甲骨をやさしく中央へ寄せながら背すじを伸ばし、ふっと緩めます。",
        "toe-spread": "両足を床につけ、靴の中で足指をやさしく広げて緩めます。窮屈ならスキップしても大丈夫です。",
        "forefoot-lift": "かかとを床につけたまま、交互につま先側を軽く上げて静かに戻します。座りっぱなしの足を起こしましょう。",
        "heel-lift": "つま先側を床につけ、かかとをやさしく上げてゆっくり下ろします。自然な呼吸を続けましょう。",
        "ankle-flex": "椅子を支えて片足を少し前へ出し、足先を手前に引いて前へ伸ばし、反対の足へ移ります。",
        "knee-extend": "座面をしっかり支え、片側のすねをゆっくり前へ伸ばして下ろします。ひざは伸ばしきらずに。",
        "hip-lift": "椅子の両側を支え、片足を少し床から浮かせて静かに下ろし、反対側へ。疲れたらいつでも休めます。",
        "glute-shift": "足裏を床につけ、左右の座骨へやさしく重心を移してひと息つきます。椅子の安定を保ちましょう。",
        "face-relax": "眉間と頬の力を抜き、唇をやさしく緩めて、上下の歯を少し離しましょう。お顔の緊張をほどきます。",
        "sense-breath": "周囲の音をひとつ静かに聴き、鼻先を通る自然な呼吸をひと息感じましょう。そのままの呼吸で大丈夫です。",
        "eye-far": "画面から目を離して、約二十秒ほど遠くをやさしく眺めましょう。準備ができたら画面へ戻ってください。",
        "bottle-press": "蓋を閉めたボトルを胸の前で軽く持ち、吸いながら前へ押し出し、吐きながらやさしく戻します。",
        "bottle-roll": "机に横置きしたボトルに手のひらを軽くのせ、前後にゆっくり転がして、反対の手へ替えます。",
        "desk-slide": "キーボードとマウスから手を離し、机の上で手のひらを前へ滑らせて背中を伸ばし、吸いながら戻します。",
        "chair-tall": "両足を床につけて座面の両端を軽く支え、背すじをすっと伸ばして胸を広げ、ゆっくり緩めます。",
        "screen-far": "モニターの四隅をやさしく見渡したあと、画面の向こうの遠くを眺めて、ゆっくり瞬きしましょう。",
        "desk-rest": "キーボードから手を離し、手のひらを上にして前腕を机にのせ、吐く息で肩の力を落とします。",
        "breath-even": "お腹か机に手を置き、テンポに合わせて四拍やさしく吸い、四拍ゆっくり吐きます。息は止めずにどうぞ。",
        "breath-long": "肩の力を抜いて、四拍軽く吸い、六拍かけてゆっくり息を吐き出します。心地よいペースで。",
        "eye-end": "目の休息タイムが終了しました。急がず、準備ができたら画面へ戻ってください。おつかれさまでした。",
    },
}


async def render_one(sem, voice, rate, text, out_path):
    async with sem:
        comm = edge_tts.Communicate(text, voice=voice, rate=rate)
        await comm.save(str(out_path))


async def main():
    sem = asyncio.Semaphore(6)
    tasks = []
    for code, (voice, rate) in VOICES.items():
        out_dir = ROOT / "src" / f"voice-{code}"
        out_dir.mkdir(parents=True, exist_ok=True)
        for key, text in PROMPTS[code].items():
            out_path = out_dir / f"{key}.mp3"
            tasks.append(render_one(sem, voice, rate, text, out_path))
    await asyncio.gather(*tasks)
    for code in VOICES:
        out_dir = ROOT / "src" / f"voice-{code}"
        files = list(out_dir.glob("*.mp3"))
        total_kb = sum(f.stat().st_size for f in files) / 1024
        print(f"voice-{code}: {len(files)} files ({total_kb:.1f} KB)")


if __name__ == "__main__":
    asyncio.run(main())
