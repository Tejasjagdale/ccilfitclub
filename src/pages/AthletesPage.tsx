import { useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Avatar, Box, Chip, Paper, TextField, Typography } from '@mui/material';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import { podiumAwards } from '../data/podiumAwards';
import gold from '../assets/awards/medal-gold.webp';
import silver from '../assets/awards/medal-silver.webp';
import bronze from '../assets/awards/medal-bronze.webp';
import { useAppData } from '../context/AppDataContext';

export default function AthletesPage() {
  const { users, currentUser, competitions, results, awards } = useAppData();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const filtered = useMemo(() => users.filter((person) =>
    person.role === 'ATHLETE' && person.status !== 'REMOVED' && (status === 'ALL' || person.status === status) &&
    `${person.firstName} ${person.lastName} ${person.employeeId} ${person.team}`.toLowerCase().includes(search.toLowerCase())
  ), [users, search, status]);
  return (
    <>
      <Box className="page-heading">
        <Typography className="overline">THE PEOPLE</Typography>
        <Typography variant="h1">Trophy cabinets</Typography>
        <Typography color="text.secondary">Explore athlete achievements and trophy collections.</Typography>
      </Box>
      <Box className="directory-tools">
        <TextField size="small" placeholder={currentUser ? "Search name, employee ID or team" : "Search athlete name"} value={search} onChange={(e) => setSearch(e.target.value)} InputProps={{ startAdornment: <SearchOutlinedIcon sx={{ mr: 1, color: 'text.secondary' }} /> }} />
        <Box className="status-filters">
          {['ALL','ACTIVE','RETIRED'].map((item) => <Chip key={item} label={item === 'ALL' ? 'Everyone' : item} onClick={() => setStatus(item)} className={status === item ? 'filter-selected' : ''} />)}
        </Box>
      </Box>
      <Paper className="athlete-table" elevation={0}>
        <Box className="athlete-table-head"><span>EMPLOYEE</span><span>Titles held</span><span /></Box>
        {filtered.map((person, index) => {
          const counts = [0, 0, 0];
          [...podiumAwards(person.id, competitions, results), ...(awards[person.id] ?? [])].forEach(award => {
            const placement = award.placement.toLowerCase();
            counts[/\b(2nd|second|silver)\b/.test(placement) ? 1 : /\b(3rd|third|bronze)\b/.test(placement) ? 2 : 0]++;
          });
          return <Box className="athlete-row" component={RouterLink} to={`/athletes/${encodeURIComponent(person.id)}`} key={person.id}>
          <Box className="athlete-name-cell">
            <Avatar className={`athlete-avatar tone-${index % 5}`}>{person.firstName[0]}{person.lastName[0]}</Avatar>
            <Box><b>{person.firstName} {person.lastName}</b>{currentUser && <small>{person.employeeId}</small>}</Box>
          </Box>
          <div className="athlete-title-counts">
            {[gold, silver, bronze].map((src, i) => <span key={src} className="athlete-medal-count" aria-label={`${counts[i]} ${['gold', 'silver', 'bronze'][i]} titles`} title={['Gold', 'Silver', 'Bronze'][i]}><img src={src} alt="" /><b>{counts[i]}</b></span>)}
          </div>
          <span className="view-profile">View profile →</span>
        </Box>;
        })}
        {filtered.length === 0 && <Box className="no-results">No athletes match your search.</Box>}
      </Paper>
    </>
  );
}
