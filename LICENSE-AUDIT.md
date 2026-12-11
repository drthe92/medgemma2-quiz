# Rà soát giấy phép ảnh trước khi công khai

Ngày rà: 11/12/2026. Nguồn: `data/phase2_manifest.csv` (manifest đóng băng của nghiên cứu).

## Kết luận ngắn

- 95 ảnh đến từ nhiều nguồn, giấy phép **không đồng nhất**: CC0, CC-BY, public domain, nhưng cũng có **CC BY-NC / NC-ND / NC-SA**, giấy phép "Unknown" và vài ca "Unconfirmed".
- Repo nghiên cứu đã public, nhưng **không nên đẩy 95 ảnh vào repo GitHub của quiz** nếu chưa rà lại. Đúng như quyết định cũ trong SPEC: host ảnh riêng, kèm ghi nguồn và giấy phép từng ảnh.
- Nếu mục tiêu là public rộng rãi (kể cả người dùng thương mại hoặc quảng bá), **25 ca dưới đây cần thay ảnh tương đương có giấy phép rõ ràng**, hoặc chỉ dùng trong bản nội bộ/phi thương mại có ghi chú.

## 25 ca cần rà

| Ca | Giấy phép | Nguồn |
|---|---|---|
| `cornea_fungal` | CC BY-NC-SA | [Oman J Ophthalmol 2013;6(2):122-126, Fig 2, PMC3779411](https://cdn.ncbi.nlm.nih.gov/pmc/blobs/bf86/3779411/24e56813179d/OJO-6-122-g002.jpg) |
| `cornea_fungal_02` | CC BY-NC-ND 3.0 | [EyeRounds Atlas: Fungal keratitis (Vislisel & Chen), Univ. of Iowa](https://webeye.ophth.uiowa.edu/eyeforum/atlas/pages/Fungal-keratitis/1a-fungal.jpg) |
| `cornea_fungal_03` | CC BY-NC-ND 3.0 | [EyeRounds Atlas: Fungal keratitis, Univ. of Iowa](https://webeye.ophth.uiowa.edu/eyeforum/atlas/pages/Fungal-keratitis/1b-fungal.jpg) |
| `cornea_fungal_04` | CC BY-NC-ND 3.0 | [EyeRounds Atlas: Fungal keratitis, Univ. of Iowa](https://webeye.ophth.uiowa.edu/eyeforum/atlas/pages/Fungal-keratitis/fungal-keratitis-201208-LRG.jpg) |
| `cornea_fungal_05` | CC BY-NC-ND 3.0 | [EyeRounds Atlas: Fungal keratitis, Univ. of Iowa](https://webeye.ophth.uiowa.edu/eyeforum/atlas/pages/Fungal-keratitis/fusarium-LRG.jpg) |
| `cornea_bacterial_01` | CC BY-NC-ND 3.0 | [EyeRounds Atlas: Corneal Satellite Infiltrates (T.J. Clark), Univ. of Iowa](https://www.eyerounds.org/atlas/pages/Corneal-Satellite-Infiltrates/infiltrates-1-LRG.jpg) |
| `cornea_bacterial_02` | CC BY-NC-ND 3.0 | [EyeRounds Atlas: Mycobacterial Keratitis (John Chen), Univ. of Iowa](https://webeye.ophth.uiowa.edu/eyeforum/atlas/photos/mycobacterial-keratitis.JPG) |
| `cornea_bacterial_05` | CC BY-NC | [Case Rep Ophthalmol 2013;4(2):12-15, Fig 1, PMC3725014](https://cdn.ncbi.nlm.nih.gov/pmc/blobs/27f3/3725014/9c855faaa852/cop-0004-0012-g01.jpg) |
| `cornea_bacterial_06` | CC BY-NC | [Case Rep Ophthalmol 2013;4(2):12-15, Fig 2, PMC3725014](https://cdn.ncbi.nlm.nih.gov/pmc/blobs/27f3/3725014/5e1e55af54f6/cop-0004-0012-g02.jpg) |
| `cornea_bacterial_07` | Unconfirmed — author manuscript, (c) Elsevier; verify reuse before redistribution | [Exp Eye Res 2021;209:108647, Fig 3, PMC8595513](https://cdn.ncbi.nlm.nih.gov/pmc/blobs/fce9/8595513/b45541a3d84a/nihms-1718413-f0003.jpg) |
| `cornea_herpes_03` | CC BY-NC-ND 3.0 | [EyeRounds Atlas: Herpes Simplex Keratitis, Univ. of Iowa](https://webeye.ophth.uiowa.edu/eyeforum/atlas/photos/Herpes/HSV-epithelial-keratitis-2-LRG.jpg) |
| `cornea_herpes_04` | CC BY-NC-ND 3.0 | [EyeRounds Atlas: Herpes Simplex Keratitis, Univ. of Iowa](https://webeye.ophth.uiowa.edu/eyeforum/atlas/photos/Herpes/HSV.jpg) |
| `cornea_herpes_05` | CC BY-NC-ND 3.0 | [EyeRounds Case 160: Herpes Simplex Keratitis (Welder et al. 2012), Fig 1](https://eyerounds.org/cases-i/case160/LARGER/Figure1-HSV.jpg) |
| `cornea_herpes_06` | CC BY-NC | [Clin Ophthalmol 2015;9:1771-1777, Fig 1, PMC4590674](https://cdn.ncbi.nlm.nih.gov/pmc/blobs/06cf/4590674/1fb02e7586e4/opth-9-1771Fig1.jpg) |
| `cornea_normal_01` | CC BY-NC-ND | [Am J Case Rep 2024;25:e944321, Fig 1, PMC11364190](https://cdn.ncbi.nlm.nih.gov/pmc/blobs/4d67/11364190/b852878769d9/amjcaserep-25-e944321-g001.jpg) |
| `fundus_glaucoma_02` | CC BY-NC 4.0 | [PMC8862619, Community Eye Health 2022;34(112):36-39, Fig 6](https://cdn.ncbi.nlm.nih.gov/pmc/blobs/1090/8862619/2e2e9cf6074c/jceh_34_112_036_f06.jpg) |
| `fundus_glaucoma_03` | CC BY-NC-SA 4.0 (journal default, unconfirmed) | [PMC9426130, Indian J Ophthalmol 2022;70(7):2648-2650, Fig 2](https://cdn.ncbi.nlm.nih.gov/pmc/blobs/6562/9426130/17009b57775a/IJO-70-2648-g002.jpg) |
| `fundus_glaucoma_04` | Unconfirmed — 1998 BMJ figure in PMC; verify reuse before redistribution | [PMC1722701, Br J Ophthalmol 1998;82(8):862-870, Fig 1](https://cdn.ncbi.nlm.nih.gov/pmc/blobs/77f1/1722701/6aa81efbebc0/97576.f1.jpg) |
| `fundus_glaucoma_05` | CC BY-NC-ND 3.0 | [EyeRounds Case 184: Pigmentary Glaucoma, Univ. of Iowa, Fig 3b](https://webeye.ophth.uiowa.edu/eyeforum/cases-i/case184/Fig-3b.jpg) |
| `vf_glaucoma` | CC BY-NC-ND 3.0 | [EyeRounds Atlas, Univ. of Iowa: POAG left eye, superior arcuate scotoma](https://webeye.ophth.uiowa.edu/eyeforum/atlas/photos/inf-notch/inf-notch-NFL-defect-HVF.PNG) |
| `vf_glaucoma_02` | Unknown (KCL teaching site) | [King's College London eHealth, POAG investigations](https://ehealth.kcl.ac.uk/tel/ophthalmology/content/unit-07/03-poag/img/glaucoma-arcuate-defect.png) |
| `vf_glaucoma_03` | Unknown (EyeGuru) | [EyeGuru, 'How to interpret visual fields: 5 most common patterns'](https://eyeguru.org/wp-content/uploads/2016/06/image00-6.png) |
| `vf_glaucoma_04` | Unknown (EyeGuru) | [EyeGuru, 'How to interpret visual fields'](https://eyeguru.org/wp-content/uploads/2016/06/image11.png) |
| `vf_glaucoma_06` | CC BY-NC (typical for journal/era, not re-verified) | [Clin Ophthalmol, PMC2693987, Fig 4](https://cdn.ncbi.nlm.nih.gov/pmc/blobs/ad8a/2693987/c8a3dfe75c9e/co-2-475f4.jpg) |
| `vf_normal_02` | CC BY-NC-ND 3.0 | [EyeRounds Tutorial: Visual Field Testing (Carroll & Johnson 2013), Fig 6](https://eyerounds.org/tutorials/VF-testing/VF-tutorial-6.gif) |

## Cách xử lý đề xuất

1. **Bản demo nội bộ / phi thương mại:** giữ nguyên, hiển thị nguồn + giấy phép ngay dưới ảnh (app đã làm). Ghi rõ "chỉ dùng cho nghiên cứu/giáo dục, không tái phân phối thương mại".
2. **Bản public trên GitHub Pages:** chỉ host các ảnh CC0/CC-BY/public domain; thay 25 ca trên bằng ảnh tương đương từ nguồn mở, cập nhật `phase2_manifest.csv` và chạy lại `scripts/build_data.py`.
3. **Nếu giữ nguyên ảnh:** đặt ảnh trên một host riêng có kiểm soát (R2/Firebase Hosting/website bệnh viện), không commit vào git; thêm trang ghi công và cơ chế liên hệ/gỡ ảnh.
4. **Ca "Unconfirmed":** không public cho đến khi xác minh được quyền tái sử dụng từ nhà xuất bản hoặc tác giả.

## Lưu ý

- Giấy phép CC BY-NC-ND cấm sử dụng thương mại và cấm tác phẩm phái sinh; việc crop/resize có thể bị coi là phái sinh tùy cách hiểu. Không nên dùng cho bản public thương mại.
- CC BY-NC-SA có điều kiện share-alike; nếu chỉ hiển thị ảnh trong quiz miễn phí, cần ghi công và chia sẻ tương ứng theo giấy phép.
- Đây là rà soát kỹ thuật từ metadata, **không phải ý kiến pháp lý**. Trước khi public, nên kiểm tra lại từng URL nguồn và điều khoản tại thời điểm đăng.
