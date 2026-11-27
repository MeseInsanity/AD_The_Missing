<script>
import ECTimeStudy from "./ECTimeStudy";
import NormalTimeStudy from "./NormalTimeStudy";
import TimeStudyConnection, { TimeStudyConnectionSetup } from "./TimeStudyConnection";
import { TimeStudySetup } from "./TimeStudyButton";

const WIDTH = 102;
const HEIGHT = 10;
const COLUMN_STEP = 21;
const ROW_STEP = 14;

export default {
  name: "KN0052LayoutMock",
  components: { ECTimeStudy, NormalTimeStudy, TimeStudyConnection },
  data() {
    return { bypass: Array(10).fill(false) };
  },
  computed: {
    layout() {
      const studies = [];
      const positions = {};
      const connections = [];
      const add = (key, study, column, row, path) => {
        const setup = new TimeStudySetup({ study, row, column });
        setup.left = column * COLUMN_STEP;
        setup.top = row * ROW_STEP;
        setup.width = 18;
        setup.height = HEIGHT;
        if (path !== undefined) Object.defineProperty(setup, "path", { value: path });
        positions[key] = setup;
        studies.push(setup);
      };
      const ts = (id, column, row, path) => add(`ts${id}`, TimeStudy(id), column, row, path);
      const ec = (id, column, row) => add(`ec${id}`, TimeStudy.eternityChallenge(id), column, row);
      const j = (id, column, row, path) => {
        const study = Object.create(TimeStudy(id));
        if (path !== undefined) Object.defineProperty(study, "path", { value: path });
        add(`ts${id}`, study, column, row, path);
      };
      ts(41, 1.5, 0);
      ts(42, 2.5, 0);
      ec(5, 3.5, 0);
      j(113, this.bypass[1] ? 3 : 1, this.bypass[1] ? 2 : 1, TIME_STUDY_PATH.INFINITY_DIM);
      ts(51, 2, 1);
      const replacement = Object.create(TimeStudy(62));
      Object.defineProperty(replacement, "config", { value: { ...TimeStudy(62).config, displayId: "41j (仮)" } });
      add("ts62", replacement, 3, 1);
      ec(1, 1, 2);
      ts(61, 2, 2);
      ec(3, 0, 3);
      ts(71, 1, 3);
      ts(72, 2, 3);
      ts(73, 3, 3);
      ec(2, 4, 3);
      j(114, 0, 4, TIME_STUDY_PATH.ANTIMATTER_DIM);
      ts(81, 1, 4);
      ts(82, 2, 4);
      ts(83, 3, 4);
      j(112, 4, 4, TIME_STUDY_PATH.TIME_DIM);
      ts(91, 1, 5);
      ts(92, 2, 5);
      ts(93, 3, 5);
      ts(101, 1, 6);
      ts(102, 2, 6);
      ts(103, 3, 6);
      j(155, this.bypass[7] ? 3 : 0, this.bypass[7] || this.bypass[8] ? 7 : 8);
      ec(7, 1, this.bypass[8] ? 7 : 8);
      ts(111, 2, 7);
      const junction = { type: null, path: TIME_STUDY_PATH.NONE, isBought: TimeStudy(111).isBought };
      const junctionSetup = new TimeStudySetup({ study: junction, row: 8, column: 2 });
      Object.assign(junctionSetup, { left: 2 * COLUMN_STEP, top: 8 * ROW_STEP, width: 18, height: HEIGHT });
      positions.junction = junctionSetup;
      ec(8, 3, 8);
      j(153, this.bypass[8] ? 1 : 4, 8, TIME_STUDY_PATH.PASSIVE);
      ts(121, 1, 9);
      ts(122, 2, 9);
      ts(123, 3, 9);
      ec(6, 0, 10);
      ts(131, 1, 10);
      ts(132, 2, 10);
      ts(133, 3, 10);
      j(154, 4, 10, TIME_STUDY_PATH.IDLE);
      j(152, 0, 11, TIME_STUDY_PATH.ACTIVE);
      ts(141, 1, 11);
      ts(142, 2, 11);
      ts(143, 3, 11);
      ec(4, 4, 11);
      j(156, this.bypass[9] ? 3 : 0, 12);
      ec(9, 1, 12);
      ts(151, 2, 12);
      ts(161, 1, 13);
      ts(162, 3, 13);

      const allPositions = studies.concat(junctionSetup);
      const height = 13 * ROW_STEP + HEIGHT;
      const connect = (from, to) => {
        const source = positions[from].study;
        const target = positions[to].study;
        const connection = { from: source, to: target, isOverridden: false };
        const setup = new TimeStudyConnectionSetup(connection);
        setup.setPosition(allPositions, WIDTH, height);
        connections.push(setup);
      };
      [["ts41", "ts51"], ["ts42", "ts51"], ["ts42", "ec5"], ["ts51", "ts61"],
        ["ts61", "ts71"], ["ts61", "ts72"], ["ts61", "ts73"], ["ts71", "ts81"],
        ["ts72", "ts82"], ["ts73", "ts83"], ["ts81", "ts91"], ["ts82", "ts92"],
        ["ts83", "ts93"], ["ts91", "ts101"], ["ts92", "ts102"], ["ts93", "ts103"],
        ["ts101", "ts111"], ["ts102", "ts111"], ["ts103", "ts111"], ["ts111", "junction"],
        ["junction", "ts121"], ["junction", "ts122"], ["junction", "ts123"],
        ["ts121", "ts131"], ["ts122", "ts132"], ["ts123", "ts133"], ["ts131", "ts141"],
        ["ts132", "ts142"], ["ts133", "ts143"], ["ts141", "ts151"], ["ts142", "ts151"],
        ["ts143", "ts151"], ["ts151", "ts161"], ["ts151", "ts162"], ["ts72", "ec1"],
        ["ts71", "ec3"], ["ts73", "ec2"], ["ts111", "ec7"], ["ts122", "ec8"], ["ts131", "ec6"],
        ["ts143", "ec4"], ["ts151", "ec9"]].forEach(([from, to]) => connect(from, to));
      [[1, "ec1", "ts72", "ts113"], [2, "ec2", "ts73", "ts112"], [3, "ec3", "ts71", "ts114"],
        [4, "ec4", "ts143", "ts154"], [5, "ec5", "ts42", "ts62"], [6, "ec6", "ts131", "ts152"],
        [7, "ec7", "ts111", "ts155"], [8, "ec8", "ts122", "ts153"], [9, "ec9", "ts151", "ts156"]]
        .forEach(([id, challenge, study, target]) => connect(this.bypass[id] ? study : challenge, target));
      return { studies, connections, height, junction: junctionSetup };
    },
    treeStyle() {
      return { width: `${WIDTH}rem`, height: `${this.layout.height}rem` };
    },
    dotStyle() {
      return { left: `${this.layout.junction.left + 9}rem`, top: `${this.layout.junction.top + HEIGHT / 2}rem` };
    },
  },
  methods: {
    setBypass(id, value) {
      this.$set(this.bypass, id, value);
    },
    studyComponent(setup) {
      return setup.study.type === TIME_STUDY_TYPE.ETERNITY_CHALLENGE ? "ECTimeStudy" : "NormalTimeStudy";
    },
  },
};
</script>

<template>
  <div class="kn-layout-mock">
    <p>KN-0052 layout mock — preview only. Study buttons are disabled; bypass switches do not change your save.</p>
    <p>41j uses the current TS62 description and effect as a placeholder.</p>
    <div class="kn-layout-controls">
      <label v-for="id in 9" :key="id">
        <input
          type="checkbox"
          :checked="bypass[id]"
          @change="setBypass(id, $event.target.checked)"
        > EC{{ id }} bypass
      </label>
    </div>
    <div
      class="l-time-study-tree l-time-studies-tab__tree kn-layout-tree"
      :style="treeStyle"
      inert
    >
      <component
        :is="studyComponent(setup)"
        v-for="setup in layout.studies"
        :key="setup.study.type.toString() + '-' + setup.study.id.toString()"
        :setup="setup"
      />
      <span class="kn-layout-junction" :style="dotStyle" />
      <svg :style="treeStyle" class="l-time-study-connection">
        <TimeStudyConnection
          v-for="(setup, index) in layout.connections"
          :key="index"
          :setup="setup"
        />
      </svg>
    </div>
  </div>
</template>

<style scoped>
.kn-layout-mock { text-align: center; }
.kn-layout-controls { display: flex; gap: 1rem; flex-wrap: wrap; justify-content: center; margin: 1rem; }
.kn-layout-tree { pointer-events: none; }
.kn-layout-tree >>> .l-hint-text--time-study { display: block !important; }
.kn-layout-junction { position: absolute; width: 1.8rem; height: 1.8rem; border-radius: 50%;
  background: #888; transform: translate(-50%, -50%); z-index: 1; }
</style>
