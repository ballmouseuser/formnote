export async function compressPhoto(file: File): Promise<{ id: string; name: string; data: string }> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("JPG, PNG, WebP 사진을 선택해 주세요.");
  if (file.size > 15 * 1024 * 1024) throw new Error("사진 한 장은 15MB 이하로 선택해 주세요.");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas"); canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("사진을 처리할 수 없습니다.");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    let data = canvas.toDataURL("image/jpeg", .72); if (data.length > 850000) data = canvas.toDataURL("image/jpeg", .45);
    if (data.length > 900000) throw new Error("사진 용량이 큽니다. 더 작은 사진을 선택해 주세요.");
    return { id: crypto.randomUUID(), name: file.name, data };
  } catch (error) { throw new Error(error instanceof Error && !error.message.includes("decode") ? error.message : "사진을 읽을 수 없습니다. 다른 사진을 선택해 주세요."); }
  finally { URL.revokeObjectURL(url); }
}
