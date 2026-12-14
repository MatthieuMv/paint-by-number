// The print is assembled in depth order. Paths follow the key lines of the
// approved print. The figures turn like hinged paper cutouts, behind the sheet.
const portrait = {
  child: "M16 780Q21 764 31 758Q22 742 31 722L27 715L33 705Q35 691 52 693Q64 675 79 659L89 648L91 642Q84 633 88 621L76 628L78 616L89 613Q101 592 126 598Q137 599 141 620L149 630L147 643L133 651L130 655Q143 665 124 713L119 744L111 743L106 753Q122 757 118 776Q115 789 57 785Q36 791 34 785Z",
  guest: "M390 783Q336 790 250 782L236 775L243 749L225 747L215 753L217 739L227 726L249 718L263 695L278 656L289 637L288 631L272 625L266 611L271 604L274 584L267 586L280 574L294 569Q308 555 323 570Q337 572 333 590L343 591L342 597L326 596L327 620L335 623L348 643L360 668Q379 653 384 696L390 751Z",
  cloth: "M0 37L173 37Q160 92 149 148L109 146Q84 172 49 184L23 180Q13 204 0 202Z",
  emblem: [67, 91, 18],
  tray: "M148 763L151 754L165 749L165 736L191 738L194 731L217 730L219 741L244 742L243 771Q190 778 150 770Z",
  birds: [[247,171,17,11],[260,165,14,9],[268,156,20,10],[292,172,20,12],[311,166,19,11]],
}
const panorama = {
  child: "M119 780L128 753L131 718L124 717L128 696L123 693L128 672Q100 636 142 599L124 599L138 588L131 583Q133 574 153 557L171 563L176 550L202 535L226 519L242 515L241 504L237 485L217 497L229 468L247 469Q273 440 304 457Q316 463 318 489L325 498L320 522L292 535Q308 550 270 603L250 649L233 644L224 661Q246 678 238 701L232 726L221 768L252 791L255 799Q228 806 195 801L196 774L192 731L182 739L153 729L146 757L175 767L175 776Z",
  guest: "M1488 796Q1463 819 1225 802L1201 790L1198 765L1182 770L1180 757L1153 749L1161 734L1175 710L1197 703L1223 689L1249 658L1243 578L1250 553L1232 537L1212 536L1204 508L1210 491L1210 477L1196 482L1206 467L1218 464L1235 449L1244 451Q1248 427 1280 449Q1309 446 1303 472L1318 471L1316 480L1297 483L1302 502L1291 520L1315 517L1320 531Q1358 547 1377 587Q1414 558 1425 645L1421 652Q1446 697 1442 744L1458 745Z",
  cloth: "M46 59L298 59L232 205L185 202Q150 241 115 251L82 249L42 280L32 280L46 207Z",
  emblem: [137,127,24],
  tray: "M1043 756L1076 742L1072 728L1118 728L1118 712L1166 713L1162 727L1205 733L1208 788Q1088 799 1043 777Z",
  birds: [[1310,209,30,17],[1329,200,21,12],[1345,188,28,15],[1381,211,31,16],[1412,203,28,15]],
}
const ease = t => t * t * (3 - 2 * t)
const part = t => ease(Math.min(1, Math.max(0, t)))

function veranda(canvas, format, art) {
  const phone = format === "phone"
  const w = canvas.width = art.naturalWidth
  const h = canvas.height = art.naturalHeight
  const ink = canvas.getContext("2d")
  const shapes = phone ? portrait : panorama
  const floor = phone ? 724 : 716
  const rail = phone ? 615 : 540
  const paper = phone ? [15,279,360,241] : [342,124,803,537]
  const clip = (path, draw) => {
    ink.save()
    ink.clip(typeof path === "string" ? new Path2D(path) : path)
    draw()
    ink.restore()
  }
  const patch = (x,y,width,height) => ink.drawImage(art,x,y,width,height,x,y,width,height)
  const repeat = ([sx,sy,sw,sh], x,y,width,height) => {
    for (let offset=0;offset<width;offset+=sw) {
      const strip = Math.min(sw,width-offset)
      ink.drawImage(art,sx,sy,strip,sh,x+offset,y,strip,height)
    }
  }
  const pivot = (x,y,angle) => {
    ink.translate(x,y)
    ink.rotate(angle)
    ink.translate(-x,-y)
  }
  const layer = (amount, draw) => {
    if (!amount) return
    ink.save()
    ink.globalAlpha *= amount
    draw()
    ink.restore()
  }

  return position => {
    const at = step => part(position - step + 1)
    // The bare washi is sampled from the blank sheet. Intensify the sea
    // and the wiped blue of the sky separately, as on two printing blocks.
    ink.drawImage(art, paper[0]+5,paper[1]+24,paper[2]-10,paper[3]-32,0,0,w,h)
    layer(at(4), () => repeat(phone ? [154,535,115,74] : [1149,430,51,98],
      0,phone ? 260 : 367,w,phone ? 464 : 349))
    layer(at(6), () => repeat(phone ? [175,64,70,153] : [1149,58,158,215],
      0,0,w,phone ? 264 : 371))
    // The hills approach from either side. The snow cap is printed last.
    layer(at(7), () => {
      if (phone) clip("M0 221H104L194 255V279H0Z",()=>patch(0,221,194,58))
      else clip("M1145 305H1200L1250 339L1305 327L1365 312H1488V378H1145Z",()=>patch(1145,305,343,73))
    })
    layer(at(8), () => {
      if (phone) clip("M186 263L281 224H372V279H186Z",()=>patch(186,224,186,55))
      else clip("M40 366H342V447L182 450L169 510L40 543Z",()=>patch(40,366,302,177))
    })
    layer(at(9), () => {
      if (phone) patch(39,201,333,78)
      else patch(1145,241,343,138)
    })
    // Continue the floor and rails under the two visitors.
    // Project the unoccupied middle of each plank past the figures.
    if (phone) {
      repeat([125,725,16,65],0,725,w,65)
      patch(0,790,w,54)
    } else {
      repeat([442,716,303,121],0,716,w,121)
    }
    const length = Math.ceil(at(3) * w)
    repeat(phone ? [149,614,59,15] : [1397,539,58,21],0,rail,length,phone ? 15 : 20)
    const lower = phone ? 666 : 622
    repeat(phone ? [143,665,65,13] : [1443,620,13,20],0,lower,Math.ceil(at(5)*w),phone ? 13 : 19)
    for (const x of phone ? [7,211,372] : [72,324,407,772,1167,1459]) {
      if (x > length) break
      const top = rail + (phone ? 13 : 18)
      const height = Math.round((floor-top+2)*at(3))
      if (height) ink.drawImage(art,...(phone ? [211,628,16,92] : [72,565,24,156]),x,top,phone ? 16 : 24,height)
    }
    // The first touches of the pine and cloth arrive from the timber post.
    if (!phone) layer(at(8),()=>clip("M40 378V287L107 256L193 251L250 253L330 283V367L149 386Z",()=>patch(40,207,290,182)))
    if (phone) {
      patch(0,0,w,29)
      ink.drawImage(art,174,29,146,25,0,29,174,25)
      patch(174,29,216,27)
      patch(373,54,17,557)
      ink.drawImage(art,374,552,16,51,373,603,17,122)
      ink.strokeStyle = "#333c40"
      ink.lineWidth = 2
      ink.beginPath()
      ink.moveTo(64,49)
      ink.lineTo(64,262)
      ink.stroke()
      patch(339,55,5,205)
    } else {
      patch(0,0,w,53)
      patch(0,0,40,734)
      patch(418,8,9,108)
      patch(1064,8,9,108)
    }
    if (at(10)) {
      if (phone) patch(0,29,170*at(10),13)
      else patch(34,52,274*at(10),15)
    }
    // The hanging cloth covers the last bough of the pine.
    if (phone) layer(at(11),()=>patch(0,181,189,26))
    else layer(at(11),()=>clip('M40 380V280L233 202L267 147L340 172V380Z',()=>patch(40,147,300,233)))
    layer(at(11),()=>{
      const fold = at(11)
      const gust = Math.sin(at(13)*Math.PI)
      pivot(phone ? 80 : 155,phone ? 38 : 60,.12*(1-fold) + .045*gust)
      clip(shapes.cloth,()=>{
        ink.drawImage(art,0,0)
        const [x,y,r] = shapes.emblem
        layer(1-at(12),()=>{
          const circle = new Path2D()
          circle.arc(x,y,r+1,0,2*Math.PI)
          clip(circle,()=>ink.drawImage(art,x-r-3,y-r-16,2*r,12,x-r-2,y-r-2,2*r+4,2*r+4))
        })
      })
    })
    if (!phone) layer(at(13),()=>{
      ink.translate(-70*(1-at(13)),0)
      patch(1348,378,107,48)
    })

    // Neutral sheet, its pegs and weighted bar stay fixed throughout.
    ink.drawImage(art,...paper,...paper)
    if (phone) {
      patch(54,256,17,34)
      patch(332,256,16,34)
      patch(7,517,372,15)
    } else {
      patch(411,89,22,54)
      patch(1060,88,22,54)
      patch(331,659,826,24)
    }
    // Restore the fine contours behind the figures once they are seated.
    layer(at(17),()=> {
      const y = phone ? 535 : 435
      if (phone) patch(146,y,w-146,h-y)
      else {
        patch(0,y,113,h-y)
        patch(113,402,216,42)
      }
      if (!phone) {
        patch(1157,y,331,h-y)
        patch(331,684,826,h-684)
      }
    })
    const finish = at(20)
    const child = at(1)
    layer(child,()=>{
      ink.translate((child-1)*(phone ? 142 : 295), -Math.abs(Math.sin(child*Math.PI*2))*(phone ? 3 : 10))
      const look = at(2)
      const bow = Math.sin(Math.PI*finish)
      pivot(phone ? 74 : 180,phone ? 770 : 776, (look-1)*(phone ? .18 : .14) + .06*bow)
      clip(shapes.child,()=>ink.drawImage(art,0,0))
    })
    const tray = at(15)
    layer(tray,()=>{
      ink.translate((1-tray)*(phone ? 68 : 136),0)
      clip(shapes.tray,()=>{
        const rim = phone ? 753 : 752
        patch(0,rim,w,h-rim)
        layer(at(16),()=>{
          ink.translate(0,-(1-at(16))*18)
          ink.drawImage(art,0,0)
        })
      })
    })
    const arrival = at(14)
    layer(arrival,()=>{
      ink.translate((1-arrival)*(phone ? 174 : 320),0)
      pivot(phone ? 310 : 1350,phone ? 775 : 789,(at(17)-1)*.12)
      clip(shapes.guest,()=>ink.drawImage(art,0,0))
    })
    // Stagger the original flock along a shallow arc over the bay.
    shapes.birds.forEach(([x,y,bw,bh],i)=>{
      const flight = phone && i === 0 ? at(13) : i < 3 ? at(18) : part((position-18)*1.5 - .45*(i-3))
      layer(flight,()=>{
        ink.translate((flight-1)*(phone ? 66 : 125), -Math.sin(flight*Math.PI)*(phone ? 9 : 17))
        patch(x,y,bw,bh)
      })
    })
    // At rest use the untouched print, including the finest hairlines.
    layer(part((position-19.8)/.2),()=>ink.drawImage(art,0,0))
  }
}
