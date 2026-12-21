<script setup lang="ts">
import { computed } from 'vue';
import type { GeneratedCv } from '~/types/generatedCv';
import { getImageUrl } from '~/composables/useSupabase';

const props = defineProps<{
  data: GeneratedCv;
}>();

const formatDate = (date: string | Date | null): string => {
  if (!date) return '';
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}年${m}月${dd}日`;
};

const formatPeriod = (date: string | Date | null): string => {
  if (!date) return '';
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}年${m}月`;
};

const today = new Date();
const todayStr = `${today.getFullYear()}　年　${String(today.getMonth() + 1).padStart(2, '0')}　月　${String(today.getDate()).padStart(2, '0')}　日`;

const photoUrl = computed(() => {
  if (!props.data.photo) return '';
  if (typeof props.data.photo === 'string') return getImageUrl(props.data.photo);
  if (import.meta.client && props.data.photo instanceof File) {
    return URL.createObjectURL(props.data.photo);
  }
  return '';
});
</script>

<template>
  <div
    id="cv-pdf-content"
    style="
      position: relative;
      width: 210mm;
      padding: 10mm 12mm;
      font-family: 'MS Mincho', 'Yu Mincho', 'Hiragino Mincho ProN', serif;
      font-size: 9pt;
      color: #000;
      background: #fff;
      box-sizing: border-box;
      line-height: 1.6;
      border: 1px solid #eee;
      box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
    "
  >
    <!-- Logo -->
    <div style="position: absolute; top: 10mm; left: 12mm">
      <img src="/images/kb-logo.svg" alt="Kakehashi Logo" style="height: 18mm; width: auto" />
    </div>

    <!-- Title -->
    <div style="text-align: center; margin-bottom: 4mm">
      <div style="font-size: 18pt; font-weight: bold; letter-spacing: 8px">履 歴 書</div>
      <div style="font-size: 11pt; font-style: italic; margin-top: 1mm">Curriculum Vitae</div>
    </div>

    <!-- Date -->
    <div style="text-align: right; margin-bottom: 3mm; font-size: 9pt">日付　{{ todayStr }}</div>

    <!-- Personal Information Section (Table + Photo) -->
    <div style="display: flex; gap: 1.5mm; align-items: flex-start; margin-bottom: 5mm">
      <!-- Info Table -->
      <table style="flex: 1; border-collapse: collapse; border: 1.5px solid #000; table-layout: fixed">
        <colgroup>
          <col style="width: 20%" />
          <col style="width: 11%" />
          <col style="width: 40%" />
          <col style="width: 11%" />
          <col style="width: 8%" />
          <col style="width: 8%" />
          <col style="width: 9%" />
        </colgroup>

        <!-- Row 1: Name, Furigana/Alfabet, Gender/Citizenship -->
        <tr>
          <td
            rowspan="2"
            style="
              border: 1px solid #000;
              padding: 3px 4px 5px;
              vertical-align: middle;
              text-align: center;
              font-weight: bold;
              white-space: nowrap;
            "
          >
            姓名<br /><span style="font-size: 7.5pt">Nama</span>
          </td>
          <td
            style="
              border-left: 1px solid #000;
              border-top: 1px solid #000;
              border-bottom: 1px dashed #000;
              padding: 1px 4px;
              font-size: 7.5pt;
              text-align: center;
              white-space: nowrap;
            "
          >
            フリガナ<br /><span style="font-size: 6.5pt">Furigana</span>
          </td>
          <td
            style="
              border-left: 1px solid #000;
              border-top: 1px solid #000;
              border-bottom: 1px dashed #000;
              padding: 3px 6px;
              font-size: 10pt;
              vertical-align: middle;
              white-space: nowrap;
              overflow: hidden;
            "
            colspan="3"
          >
            {{ data.name_furigana }}
          </td>
          <td
            style="
              border-left: 1px solid #000;
              border-top: 1px solid #000;
              border-bottom: 1px dashed #000;
              padding: 3px 4px 5px;
              text-align: center;
              vertical-align: middle;
              white-space: nowrap;
            "
          >
            <span style="font-weight: bold; font-size: 8.5pt">性別</span><br /><span style="font-size: 6.5pt"
              >Jenis kelamin</span
            >
          </td>
          <td
            style="
              border-left: 1px solid #000;
              border-top: 1px solid #000;
              border-bottom: 1px dashed #000;
              border-right: 1px solid #000;
              padding: 3px 4px 5px;
              text-align: center;
              vertical-align: middle;
              font-size: 10pt;
              white-space: nowrap;
            "
            colspan="1"
          >
            {{ data.gender }}
          </td>
        </tr>
        <tr>
          <td
            style="
              border-left: 1px solid #000;
              border-bottom: 1px solid #000;
              padding: 1px 4px;
              font-size: 7.5pt;
              text-align: center;
              white-space: nowrap;
            "
          >
            英字表記<br /><span style="font-size: 6.5pt">Alfabet</span>
          </td>
          <td
            style="
              border-left: 1px solid #000;
              border-bottom: 1px solid #000;
              padding: 3px 6px;
              font-size: 10pt;
              vertical-align: middle;
              white-space: nowrap;
              overflow: hidden;
            "
            colspan="3"
          >
            {{ data.name }}
          </td>
          <td
            style="
              border-left: 1px solid #000;
              border-bottom: 1px solid #000;
              padding: 3px 4px 5px;
              text-align: center;
              vertical-align: middle;
              white-space: nowrap;
            "
          >
            <span style="font-weight: bold; font-size: 8.5pt">国籍</span><br /><span style="font-size: 6.5pt"
              >Warga Negara</span
            >
          </td>
          <td
            style="
              border-left: 1px solid #000;
              border-bottom: 1px solid #000;
              border-right: 1px solid #000;
              padding: 3px 4px 5px;
              text-align: center;
              vertical-align: middle;
              font-size: 10pt;
              white-space: nowrap;
            "
            colspan="1"
          >
            {{ data.citizenship }}
          </td>
        </tr>

        <!-- Row 2: Address -->
        <tr>
          <td
            style="
              border: 1px solid #000;
              padding: 3px 4px 5px;
              text-align: center;
              font-weight: bold;
              vertical-align: middle;
            "
          >
            現住所<br /><span style="font-size: 7.5pt">Alamat</span>
          </td>
          <td style="border: 1px solid #000; padding: 3px 8px; font-size: 10pt; word-break: break-all" colspan="6">
            {{ data.address }}
          </td>
        </tr>

        <!-- Row 3: Nickname, Age, Height -->
        <tr>
          <td
            style="
              border: 1px solid #000;
              padding: 3px 4px 5px;
              text-align: center;
              font-weight: bold;
              vertical-align: middle;
            "
          >
            呼び名<br /><span style="font-size: 7pt">Nama Panggilan</span>
          </td>
          <td style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; white-space: nowrap" colspan="2">
            {{ data.nick_name }}
          </td>
          <td style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; white-space: nowrap">
            <span style="font-weight: bold; font-size: 8.5pt">年齢</span><br /><span style="font-size: 7pt">usia</span>
          </td>
          <td style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; white-space: nowrap">
            {{ data.age }}　<span style="font-size: 8.5pt">歳</span><br /><span style="font-size: 7pt">thn</span>
          </td>
          <td style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; white-space: nowrap">
            <span style="font-weight: bold; font-size: 8.5pt">身長</span><br /><span style="font-size: 7pt"
              >tinggi</span
            >
          </td>
          <td style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; white-space: nowrap">
            {{ data.height }}　<span style="font-size: 8.5pt">Cm</span>
          </td>
        </tr>

        <!-- Row 4: Birth date, Religion, Weight -->
        <tr>
          <td
            style="
              border: 1px solid #000;
              padding: 3px 4px 5px;
              text-align: center;
              font-weight: bold;
              vertical-align: middle;
            "
          >
            生年月日<br /><span style="font-size: 7pt">Tanggal lahir</span>
          </td>
          <td style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; white-space: nowrap" colspan="2">
            <div style="display: flex; justify-content: space-around; align-items: baseline">
              <span style="white-space: nowrap"
                >{{ data.birth_date ? new Date(data.birth_date).getFullYear() : '' }}
                <span style="font-size: 7pt">年</span></span
              >
              <span style="white-space: nowrap"
                >{{ data.birth_date ? new Date(data.birth_date).getMonth() + 1 : '' }}
                <span style="font-size: 7pt">月</span></span
              >
              <span style="white-space: nowrap"
                >{{ data.birth_date ? new Date(data.birth_date).getDate() : '' }}
                <span style="font-size: 7pt">日</span></span
              >
            </div>
          </td>
          <td style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; white-space: nowrap">
            <span style="font-weight: bold; font-size: 8.5pt">宗教</span><br /><span style="font-size: 7pt">agama</span>
          </td>
          <td style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; white-space: nowrap">
            {{ data.religion }}
          </td>
          <td style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; white-space: nowrap">
            <span style="font-weight: bold; font-size: 8.5pt">体重</span><br /><span style="font-size: 7pt"
              >berat badan</span
            >
          </td>
          <td style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; white-space: nowrap">
            {{ data.weight }}　<span style="font-size: 8.5pt">Kg</span>
          </td>
        </tr>

        <!-- Row 5: Birth place, Blood type, Marital status -->
        <tr>
          <td
            style="
              border: 1px solid #000;
              padding: 3px 4px 5px;
              text-align: center;
              font-weight: bold;
              vertical-align: middle;
            "
          >
            出生地<br /><span style="font-size: 7pt">Tempat lahir</span>
          </td>
          <td style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; white-space: nowrap" colspan="2">
            {{ data.birth_place }}
          </td>
          <td style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; white-space: nowrap">
            <span style="font-weight: bold; font-size: 8.5pt">血液型</span><br /><span style="font-size: 6.5pt"
              >golongan darah</span
            >
          </td>
          <td style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; white-space: nowrap">
            {{ data.blood_type }}型
          </td>
          <td style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; white-space: nowrap">
            <span style="font-weight: bold; font-size: 8.5pt">婚姻</span><br /><span style="font-size: 7pt"
              >Status Menikah</span
            >
          </td>
          <td style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; white-space: nowrap">
            {{ data.married_status }}
          </td>
        </tr>
      </table>

      <!-- Photo Box -->
      <div
        style="
          width: 32mm;
          border: 1.5px solid #000;
          text-align: center;
          padding: 4px;
          display: flex;
          flex-direction: column;
          align-items: center;
          box-sizing: border-box;
        "
      >
        <div v-if="photoUrl" style="width: 30mm; height: 40mm; overflow: hidden">
          <img
            :src="photoUrl"
            alt="Photo"
            style="width: 100%; height: 100%; object-fit: cover"
            crossorigin="anonymous"
          />
        </div>
        <div
          v-else
          style="
            width: 30mm;
            height: 40mm;
            border: 1px dashed #ccc;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 7pt;
            color: #ccc;
          "
        >
          写真
        </div>
      </div>
    </div>

    <!-- Education Section -->
    <table
      style="width: 100%; border-collapse: collapse; border: 1.5px solid #000; margin-bottom: 5mm; table-layout: fixed"
    >
      <colgroup>
        <col style="width: 13%" />
        <col style="width: 12%" />
        <col style="width: 3.5%" />
        <col style="width: 12%" />
        <col style="width: 38.5%" />
        <col style="width: 6.5%" />
        <col style="width: 7.5%" />
        <col style="width: 7%" />
      </colgroup>
      <tr>
        <td
          :rowspan="Math.max(data.education_histories.length, 1) + 1"
          style="
            border: 1px solid #000;
            padding: 3px 4px 5px;
            text-align: center;
            font-weight: bold;
            vertical-align: middle;
          "
        >
          <div style="font-size: 8.5pt">学歴</div>
          <div style="font-size: 7.5pt">Riwayat Pendidikan</div>
        </td>
        <td
          colspan="3"
          style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; font-weight: bold; font-size: 8.5pt"
        >
          期間<br /><span style="font-size: 7pt">Periode</span>
        </td>
        <td
          style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; font-weight: bold; font-size: 8.5pt"
        >
          学校名<br /><span style="font-size: 7pt">Nama Sekolah</span>
        </td>
        <td
          style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; font-weight: bold; font-size: 8.5pt"
        >
          学立<br /><span style="font-size: 7pt">Sekolah</span>
        </td>
        <td
          style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; font-weight: bold; font-size: 8.5pt"
        >
          専攻学科<br /><span style="font-size: 7pt">Jurusan</span>
        </td>
        <td
          style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; font-weight: bold; font-size: 8.5pt"
        >
          学校の種類<br /><span style="font-size: 6.5pt">Jenis sekolah</span>
        </td>
      </tr>
      <tr v-for="(edu, idx) in data.education_histories" :key="'edu-' + idx">
        <td
          style="
            border: 1px solid #000;
            border-right: none;
            padding: 3px 4px 5px;
            text-align: center;
            white-space: nowrap;
            font-size: 8.5pt;
          "
        >
          {{ formatPeriod(edu.start_periode) }}
        </td>
        <td
          style="
            border-top: 1px solid #000;
            border-bottom: 1px solid #000;
            padding: 2px 0;
            text-align: center;
            font-size: 8.5pt;
          "
        >
          ～
        </td>
        <td
          style="
            border: 1px solid #000;
            border-left: none;
            padding: 3px 4px 5px;
            text-align: center;
            white-space: nowrap;
            font-size: 8.5pt;
          "
        >
          {{ formatPeriod(edu.end_periode) }}
        </td>
        <td
          style="
            border: 1px solid #000;
            border-left: 1px dashed #000;
            border-right: 1px dashed #000;
            padding: 4px 6px;
            text-align: left;
            font-size: 9pt;
            word-break: break-all;
          "
        >
          {{ edu.school_name }}
        </td>
        <td
          style="
            border: 1px solid #000;
            border-left: 1px dashed #000;
            border-right: 1px dashed #000;
            padding: 3px 4px 5px;
            text-align: center;
            font-size: 8.5pt;
          "
        >
          {{ edu.ownership }}
        </td>
        <td
          style="
            border: 1px solid #000;
            border-left: 1px dashed #000;
            border-right: 1px dashed #000;
            padding: 3px 4px 5px;
            text-align: center;
            font-size: 8.5pt;
          "
        >
          {{ edu.major }}
        </td>
        <td style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; font-size: 8.5pt">
          {{ edu.school_type }}
        </td>
      </tr>
      <tr v-if="data.education_histories.length === 0">
        <td colspan="7" style="border: 1px solid #000; padding: 10mm; text-align: center; color: #ccc">-</td>
      </tr>
    </table>

    <!-- Work Experience Section -->
    <table
      style="width: 100%; border-collapse: collapse; border: 1.5px solid #000; margin-bottom: 5mm; table-layout: fixed"
    >
      <colgroup>
        <col style="width: 13%" />
        <col style="width: 12%" />
        <col style="width: 3.5%" />
        <col style="width: 12%" />
        <col style="width: 38.5%" />
        <col style="width: 21%" />
      </colgroup>
      <tr>
        <td
          :rowspan="Math.max(data.work_experiences.length, 1) + 1"
          style="
            border: 1px solid #000;
            padding: 3px 4px 5px;
            text-align: center;
            font-weight: bold;
            vertical-align: middle;
          "
        >
          <div style="font-size: 8.5pt">職歴</div>
          <div style="font-size: 7.5pt">Riwayat Pekerjaan</div>
        </td>
        <td
          colspan="3"
          style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; font-weight: bold; font-size: 8.5pt"
        >
          期間<br /><span style="font-size: 7pt">Periode</span>
        </td>
        <td
          style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; font-weight: bold; font-size: 8.5pt"
        >
          仕事内容・分野<br /><span style="font-size: 7pt">Deskripsi &amp; Bidang Pekerjaan</span>
        </td>
        <td
          style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; font-weight: bold; font-size: 8.5pt"
        >
          会社名<br /><span style="font-size: 7pt">Nama Perusahaan</span>
        </td>
      </tr>
      <tr v-for="(work, idx) in data.work_experiences" :key="'work-' + idx">
        <td
          style="
            border: 1px solid #000;
            border-right: none;
            padding: 3px 4px 5px;
            text-align: center;
            white-space: nowrap;
            font-size: 8.5pt;
          "
        >
          {{ formatPeriod(work.start_periode) }}
        </td>
        <td
          style="
            border-top: 1px solid #000;
            border-bottom: 1px solid #000;
            padding: 2px 0;
            text-align: center;
            font-size: 8.5pt;
          "
        >
          ～
        </td>
        <td
          style="
            border: 1px solid #000;
            border-left: none;
            padding: 3px 4px 5px;
            text-align: center;
            white-space: nowrap;
            font-size: 8.5pt;
          "
        >
          {{ formatPeriod(work.end_periode) }}
        </td>
        <td
          style="
            border: 1px solid #000;
            border-left: 1px dashed #000;
            border-right: 1px dashed #000;
            padding: 4px 6px;
            font-size: 8.5pt;
            word-break: break-all;
          "
        >
          {{ work.description }}
        </td>
        <td style="border: 1px solid #000; padding: 4px 6px; text-align: center; font-size: 8.5pt">
          {{ work.company_name }}
        </td>
      </tr>
      <tr v-if="data.work_experiences.length === 0">
        <td colspan="5" style="border: 1px solid #000; padding: 10mm; text-align: center; color: #ccc">-</td>
      </tr>
    </table>

    <!-- Family Section -->
    <table
      style="width: 100%; border-collapse: collapse; border: 1.5px solid #000; margin-bottom: 5mm; table-layout: fixed"
    >
      <colgroup>
        <col style="width: 13%" />
        <col style="width: 30%" />
        <col style="width: 12%" />
        <col style="width: 8%" />
        <col style="width: 37%" />
      </colgroup>
      <tr>
        <td
          :rowspan="Math.max(data.family_members.length, 1) + 1"
          style="
            border: 1px solid #000;
            padding: 3px 4px 5px;
            text-align: center;
            font-weight: bold;
            vertical-align: middle;
          "
        >
          <div style="font-size: 8pt">家族構成</div>
          <div style="font-size: 7pt">Susunan Keluarga</div>
        </td>
        <td
          style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; font-weight: bold; font-size: 8.5pt"
        >
          家族の名前<br /><span style="font-size: 7pt">Nama Anggota Keluarga</span>
        </td>
        <td
          style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; font-weight: bold; font-size: 8.5pt"
        >
          続柄<br /><span style="font-size: 7pt">Hubungan</span>
        </td>
        <td
          style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; font-weight: bold; font-size: 8.5pt"
        >
          年齢<br /><span style="font-size: 7pt">Usia</span>
        </td>
        <td
          style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; font-weight: bold; font-size: 8.5pt"
        >
          職業<br /><span style="font-size: 7pt">Pekerjaan</span>
        </td>
      </tr>
      <tr v-for="(fam, idx) in data.family_members" :key="'fam-' + idx">
        <td
          style="
            border: 1px solid #000;
            border-right: 1px dashed #000;
            padding: 4px 6px;
            font-size: 8.5pt;
            word-break: break-all;
          "
        >
          {{ fam.name }}
        </td>
        <td
          style="
            border: 1px solid #000;
            border-left: 1px dashed #000;
            border-right: 1px dashed #000;
            padding: 3px 4px 5px;
            text-align: center;
            font-size: 8.5pt;
          "
        >
          {{ fam.relationship }}
        </td>
        <td
          style="
            border: 1px solid #000;
            border-left: 1px dashed #000;
            border-right: 1px dashed #000;
            padding: 3px 4px 5px;
            text-align: center;
            font-size: 8.5pt;
          "
        >
          {{ fam.age }}
        </td>
        <td
          style="
            border: 1px solid #000;
            border-left: 1px dashed #000;
            padding: 4px 6px;
            font-size: 8.5pt;
            word-break: break-all;
          "
        >
          {{ fam.job }}
        </td>
      </tr>
      <tr v-if="data.family_members.length === 0">
        <td colspan="4" style="border: 1px solid #000; padding: 10mm; text-align: center; color: #ccc">-</td>
      </tr>
    </table>

    <!-- Qualifications / Certifications Section -->
    <table
      style="width: 100%; border-collapse: collapse; border: 1.5px solid #000; margin-bottom: 5mm; table-layout: fixed"
    >
      <colgroup>
        <col style="width: 13%" />
        <col style="width: 8%" />
        <col style="width: 7%" />
        <col style="width: 8%" />
        <col style="width: 8%" />
        <col style="width: 8%" />
        <col style="width: 8%" />
        <col style="width: 8%" />
        <col style="width: 10%" />
        <col style="width: 8%" />
        <col style="width: 8%" />
        <col style="width: 6%" />
      </colgroup>
      <!-- Row 1 -->
      <tr>
        <td
          rowspan="3"
          style="
            border: 1px solid #000;
            padding: 3px 4px 5px;
            text-align: center;
            font-weight: bold;
            vertical-align: middle;
          "
        >
          <div style="font-size: 8.5pt">資格</div>
          <div style="font-size: 7.5pt">Sertifikasi</div>
        </td>
        <td colspan="3" style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; font-weight: bold">
          <div style="font-size: 8.5pt">日本語能力</div>
          <div style="font-size: 6.5pt">kemampuan bahasa Jepang</div>
        </td>
        <td
          colspan="2"
          style="
            border: 1px solid #000;
            border-left: 1px dashed #000;
            border-right: 1px dashed #000;
            padding: 3px 4px 5px;
            text-align: center;
            font-size: 8.5pt;
          "
        >
          {{ data.japanese_certification }}
        </td>
        <td colspan="4" style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; font-weight: bold">
          <div style="font-size: 8.5pt">国際交流基金日本語基礎テスト判定</div>
          <div style="font-size: 5.5pt">
            Japan Foundation Test for Basic Japanese Notification of assessment results
          </div>
        </td>
        <td
          colspan="1"
          style="
            border: 1px solid #000;
            border-left: 1px dashed #000;
            border-right: 1px dashed #000;
            padding: 3px 4px 5px;
            text-align: center;
            font-weight: bold;
          "
        >
          <div style="font-size: 8pt">総合得点</div>
          <div style="font-size: 6.5pt">skor total</div>
        </td>
        <td
          colspan="2"
          style="
            border: 1px solid #000;
            border-left: 1px dashed #000;
            border-right: none;
            padding: 3px 2px;
            text-align: center;
            font-size: 8.5pt;
          "
        >
          {{ data.japanese_score }}
        </td>
      </tr>
      <!-- Row 2 -->
      <tr>
        <td colspan="3" style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; font-weight: bold">
          <div style="font-size: 8.5pt">特定技能測定試験合格証明書</div>
          <div style="font-size: 6.5pt">Sertifikat Lulus SSW</div>
        </td>
        <td
          colspan="3"
          style="
            border: 1px solid #000;
            border-left: 1px dashed #000;
            border-right: 13 dashed #000;
            padding: 3px 4px 5px;
            text-align: center;
            font-size: 8.5pt;
          "
        >
          {{ data.ssw_certificate }}
        </td>
        <td colspan="2" style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; font-weight: bold">
          <div style="font-size: 8.5pt">専門級・随時3級有無</div>
          <div style="font-size: 6.5pt">Senmonkyu / Zuiji san kyu</div>
        </td>
        <td
          colspan="1"
          style="
            border: 1px solid #000;
            border-left: 1px dashed #000;
            border-right: 1px dashed #000;
            padding: 3px 4px 5px;
            text-align: center;
            font-size: 8.5pt;
          "
        >
          {{ data.ssw_level ? '有' : '無' }}
        </td>
        <td colspan="1" style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; font-weight: bold">
          <div style="font-size: 8pt">運転免許証</div>
          <div style="font-size: 6.5pt">SIM</div>
        </td>
        <td
          colspan="1"
          style="
            border: 1px solid #000;
            border-left: 1px dashed #000;
            padding: 3px 4px 5px;
            text-align: center;
            font-size: 8.5pt;
          "
        >
          {{ data.sim }}
        </td>
      </tr>
      <!-- Row 3 -->
      <tr>
        <td colspan="4" style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; font-weight: bold">
          <div style="font-size: 8.5pt">過去の在留資格認定証明書交付申請歴</div>
          <div style="font-size: 6.5pt">Riwayat pengajuan COE</div>
        </td>
        <td
          colspan="1"
          style="
            border: 1px solid #000;
            border-left: 1px dashed #000;
            border-right: 1px dashed #000;
            padding: 3px 4px 5px;
            text-align: center;
            font-size: 8pt;
          "
        >
          <div style="line-height: 1.1">
            {{ data.coe_application_history || '無' }}<br />
            <span style="font-size: 6.5pt">{{ data.coe_application_history ? '' : 'Tidak' }}</span>
          </div>
        </td>
        <td colspan="3" style="border: 1px solid #000; padding: 3px 4px 5px; text-align: center; font-weight: bold">
          <div style="font-size: 8.5pt">日本への過去の出入国回数</div>
          <div style="font-size: 6.5pt">Berapa kali masuk/keluar Jepang</div>
        </td>
        <td
          colspan="1"
          style="
            border: 1px solid #000;
            border-left: 1px dashed #000;
            border-right: 1px dashed #000;
            padding: 3px 4px 5px;
            text-align: center;
            font-size: 8.5pt;
          "
        >
          {{ data.japan_entry_exit_count || '0' }} 回
        </td>
        <td colspan="4" style="border: 1px solid #000; padding: 0">
          <div
            style="
              text-align: center;
              font-weight: bold;
              font-size: 8pt;
              border-bottom: 1px dashed #000;
              padding: 1px 0;
            "
          >
            直近の出入国歴
          </div>
          <div style="display: flex; justify-content: space-around; font-size: 7.5pt; padding: 1px 0">
            <span style="border-right: 1px dashed #000; padding: 0 4px">{{
              formatPeriod(data.latest_japan_entry_date) || '　年　月'
            }}</span>
            <span>～</span>
            <span style="padding: 0 4px">{{ formatPeriod(data.latest_japan_exit_date) || '　年　月' }}</span>
          </div>
        </td>
      </tr>
    </table>

    <!-- Self Appeal Section -->
    <table
      style="width: 100%; border-collapse: collapse; border: 1.5px solid #000; margin-top: 10mm; table-layout: fixed"
    >
      <tr>
        <td
          style="border: 1px solid #000; padding: 3px 4px 4px; text-align: center; font-weight: bold; font-size: 8.5pt"
        >
          自己アピール<br /><span style="font-size: 7pt">Self-appeal</span>
        </td>
      </tr>
      <tr>
        <td
          style="
            border: 1px solid #000;
            padding: 8px 12px;
            min-height: 25mm;
            vertical-align: top;
            line-height: 1.6;
            white-space: pre-wrap;
            word-break: break-all;
            font-size: 9pt;
          "
        >
          {{ data.self_appeal }}
        </td>
      </tr>
    </table>
  </div>
</template>
