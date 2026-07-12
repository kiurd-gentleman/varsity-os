import { fillTemplate, generateAgreementPDF } from "./utils/agreementUtils"; // আপনার ইউটিলিটি ফাইলের পাথ অনুযায়ী এটি নিশ্চিত করুন

// ... অন্যান্য কোড বা স্টেট (useState, ইত্যাদি)

const createAgreement = async () => {
  // 🔴 TEMPORARY DEBUG — সমস্যা ধরার পর এই checkpoint গুলো সরিয়ে ফেলব
  alert("১) বাটন ক্লিক হয়েছে, function শুরু হচ্ছে...");
  
  if (!assignedTo?.name && !assignedToQuery.trim()) { 
    alert("⚠️ Assigned To ফাঁকা — নাম দিন"); 
    return; 
  }
  
  alert("২) Assigned To ঠিক আছে: " + (assignedTo?.name || assignedToQuery));
  
  if (!template) { 
    alert("❌ সমস্যা: Template পাওয়া যাচ্ছে না (template = " + template + ")"); 
    return; 
  }
  
  alert("৩) Template ঠিক আছে: " + template.name);
  
  setSaving(true);
  
  try {
    const finalAssignedName = assignedTo?.name || assignedToQuery.trim();
    const filled = fillTemplate(template.bodyText, placeholderData);
    
    alert("৪) Template fill হয়েছে, length: " + filled.length);

    const blob = generateAgreementPDF(template.name, filled);
    
    alert("৫) PDF blob তৈরি হয়েছে, size: " + blob.size);

    const file = new File(
      [blob], 
      `${template.name.replace(/\s+/g, "_")}_${finalAssignedName.replace(/\s+/g, "_")}.pdf`, 
      { type: "application/pdf" }
    );
    
    alert("৬) File object তৈরি হয়েছে: " + file.name);

    const uploaded = await uploadFile(`agreements/${Date.now()}`, file);
    
    alert("৭) Storage upload সফল, URL: " + uploaded.url.slice(0, 50));

    const saved = await add(COLLECTIONS.agreements, {
      name: `${template.name} — ${finalAssignedName}`,
      agreementNumber: `AGR-${Date.now().toString(36).toUpperCase()}`,
      category: template.category, 
      type: template.type, 
      templateId: template.id,
      assignedToType, 
      assignedToId: assignedTo?.id || null, 
      assignedToName: finalAssignedName,
      status: "active", 
      currentVersion: 1, 
      currentFileUrl: uploaded.url,
      filledData: placeholderData, 
      effectiveDate: effectiveDate || null, 
      expiryDate: expiryDate || null,
      owner: profile?.name, 
      createdBy: profile?.name,
    });
    
    alert("৮) Firestore এ Agreement সংরক্ষিত হয়েছে, id: " + saved.id);

    await saveVersion(
      COLLECTIONS.agreements, 
      saved.id, 
      { fileUrl: uploaded.url, filledData: placeholderData }, 
      profile?.name, 
      "প্রাথমিক তৈরি (Version 1)"
    );
    
    alert("৯) Version history সংরক্ষিত হয়েছে — সব শেষ! ✅");

    await logActivity(
      profile?.id, 
      profile?.name, 
      "নতুন Agreement তৈরি", 
      saved.id ? `${template.name} — ${finalAssignedName}` : ""
    );

    onCreated();
  } catch (e) {
    alert("❌ ERROR ধরা পড়েছে: " + (e?.message || String(e)));
    console.error(e);
  }
  
  setSaving(false);
};
