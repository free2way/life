import React from 'react';
import { ArrowRight, BookOpen, CalendarDays, ChevronDown, Clock3, Compass, Feather, MapPin, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { CHINA_CITIES, findCityInfo } from '../engine/constants';
import { BirthInput, MigrationRecord } from '../engine/types';

interface InputPanelProps {
  value: BirthInput;
  onChange: (next: BirthInput) => void;
  onSubmit: () => void;
  onLoadDemo: () => void;
  feedback: string;
}

export const InputPanel: React.FC<InputPanelProps> = ({
  value,
  onChange,
  onSubmit,
  onLoadDemo,
  feedback,
}) => {
  const updateField = <K extends keyof BirthInput>(key: K, val: BirthInput[K]) => {
    onChange({ ...value, [key]: val });
  };

  const handleCityChange = (city: string) => {
    const found = findCityInfo(city);
    onChange({
      ...value,
      birthCity: city,
      longitude: found ? found.longitude : value.longitude,
    });
  };

  const addMigration = () => {
    const next: MigrationRecord = {
      id: `mig-${Date.now()}`,
      startAge: 25,
      endAge: null,
      city: '上海',
    };
    updateField('migrations', [...value.migrations, next]);
  };

  const updateMigration = (id: string, patch: Partial<MigrationRecord>) => {
    updateField(
      'migrations',
      value.migrations.map((m) => (m.id === id ? { ...m, ...patch } : m))
    );
  };

  const removeMigration = (id: string) => {
    updateField(
      'migrations',
      value.migrations.filter((m) => m.id !== id)
    );
  };

  const dateStr = `${value.year}-${String(value.month).padStart(2, '0')}-${String(value.day).padStart(2, '0')}`;
  const timeStr = `${String(value.hour).padStart(2, '0')}:${String(value.minute).padStart(2, '0')}`;

  return <section className="studio-panel birth-panel">
    <div className="panel-heading"><span className="panel-icon"><Feather/></span><div><h2>生辰录入</h2><small>BIRTH DETAILS</small></div>
      <button className="sample-link" type="button" onClick={onLoadDemo}><BookOpen size={14}/>载入示例</button>
    </div>
    <form onSubmit={e=>{e.preventDefault();onSubmit();}}>
      <div className="birth-grid">
        <label htmlFor="birth-name">命主姓名<input id="birth-name" value={value.name} onChange={e=>updateField('name',e.target.value)} required placeholder="请输入姓名"/></label>
        <div><span className="field-name">性别</span><div className="gender-choice">{(['male','female'] as const).map((g,i)=>
          <button type="button" key={g} aria-pressed={value.gender===g} onClick={()=>updateField('gender',g)}>{i===0?'乾造 · 男':'坤造 · 女'}</button>)}</div></div>
        <label>出生日期 <small>公历</small><span className="field-shell"><CalendarDays size={15}/><input aria-label="出生日期" type="date" min="1905-01-01" max="2060-12-31" required value={dateStr} onChange={e=>{
          const [year,month,day]=e.target.value.split('-').map(Number);
          if(year && month && day) onChange({...value,year,month,day});
        }}/></span></label>
        <label>出生时刻 <small>北京时间</small><span className="field-shell"><Clock3 size={15}/><input aria-label="出生时刻" type="time" required value={timeStr} onChange={e=>{
          if (!e.target.value) return;
          const [hour,minute]=e.target.value.split(':').map(Number);
          onChange({...value,hour,minute});
        }}/></span></label>
        <label>出生地点<span className="field-shell"><MapPin size={15}/><input list="china-cities-list" value={value.birthCity} onChange={e=>handleCityChange(e.target.value)}/></span></label>
        <label>推演年份<input type="number" min="1950" max="2080" value={value.currentYear} onChange={e=>updateField('currentYear',Number(e.target.value))}/></label>
      </div>
      <datalist id="china-cities-list">{CHINA_CITIES.map(c=><option key={c.name} value={c.name}/>)}</datalist>
      <details className="birth-options"><summary><SlidersHorizontal size={14}/> 校时与迁居设置 <ChevronDown size={14}/></summary>
        <div className="birth-grid">
          <label>曾用名<input value={value.formerName || ''} onChange={e=>updateField('formerName',e.target.value)} placeholder="选填"/></label>
          <label>出生地经度<input type="number" step=".01" min="-180" max="180" value={value.longitude} onChange={e=>updateField('longitude',Number(e.target.value))}/></label>
        </div>
        <label className="solar-check"><input type="checkbox" checked={value.useTrueSolarTime} onChange={e=>updateField('useTrueSolarTime',e.target.checked)}/>启用真太阳时校正</label>
        <div className="migration-title">迁居轨迹<button type="button" onClick={addMigration}><Plus size={14}/>添加</button></div>
        {value.migrations.map(m=><div key={m.id} className="migration-row">
          <input type="number" aria-label="迁入年龄" value={m.startAge} onChange={e=>updateMigration(m.id,{startAge:Number(e.target.value)})}/><span>至</span>
          <input type="number" aria-label="迁出年龄" placeholder="至今" value={m.endAge??''} onChange={e=>updateMigration(m.id,{endAge:e.target.value?Number(e.target.value):null})}/><span>岁</span>
          <input aria-label="迁居城市" list="china-cities-list" value={m.city} onChange={e=>updateMigration(m.id,{city:e.target.value})}/>
          <button type="button" aria-label="删除迁居记录" onClick={()=>removeMigration(m.id)}><Trash2 size={14}/></button>
        </div>)}
      </details>
      <button type="submit" className="calculate"><Compass size={16}/>起盘推演<ArrowRight size={16}/></button>
      <span className="form-feedback" role="status">{feedback}</span>
    </form>
  </section>;
};
